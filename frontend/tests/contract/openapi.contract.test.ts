import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * `SA-14`: every route and field the frontend uses must exist in the backend's
 * OpenAPI document or be documented as a gap with a fallback (SPEC §9).
 *
 * The document is committed as `application/backend/openapi.json` and kept
 * current by `scripts/export_openapi.py` plus the backend snapshot test, so
 * this suite does not need a running API.
 */

type OpenApiSchema = {
  $ref?: string
  type?: string
  properties?: Record<string, OpenApiSchema>
  required?: string[]
  items?: OpenApiSchema
  anyOf?: OpenApiSchema[]
}

type OpenApiOperation = {
  parameters?: Array<{ name: string; in: string }>
  requestBody?: {
    content?: Record<string, { schema?: OpenApiSchema }>
  }
  responses?: Record<
    string,
    { content?: Record<string, { schema?: OpenApiSchema }> }
  >
}

type OpenApiDocument = {
  paths: Record<string, Record<string, OpenApiOperation>>
  components: { schemas: Record<string, OpenApiSchema> }
}

const document: OpenApiDocument = JSON.parse(
  readFileSync(resolve(process.cwd(), '..', 'backend', 'openapi.json'), 'utf8'),
) as OpenApiDocument

function schemaName(reference: string): string {
  return reference.split('/').at(-1) ?? reference
}

function resolveSchema(schema: OpenApiSchema | undefined): OpenApiSchema {
  if (!schema) {
    return {}
  }

  if (schema.$ref) {
    return document.components.schemas[schemaName(schema.$ref)] ?? {}
  }

  if (schema.anyOf) {
    return schema.anyOf.map(resolveSchema).find((item) => item.type !== 'null') ?? {}
  }

  return schema
}

function operation(method: string, path: string): OpenApiOperation {
  const entry = document.paths[path]

  expect(entry, `missing path ${path}`).toBeDefined()

  const op = entry?.[method.toLowerCase()]

  expect(op, `missing ${method.toUpperCase()} ${path}`).toBeDefined()

  return op ?? {}
}

function responseSchema(op: OpenApiOperation): OpenApiSchema {
  return resolveSchema(
    op.responses?.['200']?.content?.['application/json']?.schema ??
      op.responses?.['201']?.content?.['application/json']?.schema,
  )
}

function requestSchema(op: OpenApiOperation): OpenApiSchema {
  return resolveSchema(op.requestBody?.content?.['application/json']?.schema)
}

/**
 * Routes called by the service layer, in the OpenAPI naming (`{id}` becomes
 * the backend's parameter name). `DELETE` routes are included even though they
 * only appear in admin screens.
 */
const ROUTES: ReadonlyArray<[string, string]> = [
  ['post', '/api/v1/token'],
  ['get', '/api/v1/users/me'],
  ['put', '/api/v1/users/me/password'],

  ['get', '/api/v1/categories/'],
  ['post', '/api/v1/categories/'],
  ['put', '/api/v1/categories/{category_id}'],
  ['delete', '/api/v1/categories/{category_id}'],

  ['get', '/api/v1/suppliers/'],
  ['get', '/api/v1/suppliers/search/'],
  ['post', '/api/v1/suppliers/'],
  ['put', '/api/v1/suppliers/{supplier_id}'],
  ['delete', '/api/v1/suppliers/{supplier_id}'],

  ['get', '/api/v1/customers/'],
  ['get', '/api/v1/customers/search/'],
  ['post', '/api/v1/customers/'],
  ['put', '/api/v1/customers/{customer_id}'],
  ['delete', '/api/v1/customers/{customer_id}'],

  ['get', '/api/v1/products/'],
  ['get', '/api/v1/products/search/'],
  ['get', '/api/v1/products/{product_id}'],
  ['post', '/api/v1/products/'],
  ['put', '/api/v1/products/{product_id}'],
  ['delete', '/api/v1/products/{product_id}'],

  ['get', '/api/v1/batches/'],
  ['get', '/api/v1/batches/{batch_id}'],
  ['post', '/api/v1/batches/'],
  ['delete', '/api/v1/batches/{batch_id}'],

  ['get', '/api/v1/sales/'],
  ['get', '/api/v1/sales/{sale_id}'],
  ['post', '/api/v1/sales/'],

  ['get', '/api/v1/losses/'],
  ['post', '/api/v1/losses/'],

  ['get', '/api/v1/inventory-transactions/'],
  ['get', '/api/v1/inventory-transactions/summary/overview'],
  ['get', '/api/v1/inventory-transactions/today/activity'],

  ['get', '/api/v1/reports/low-stock'],
  ['get', '/api/v1/reports/expiring-soon'],
  ['get', '/api/v1/reports/sales-performance'],
  ['get', '/api/v1/reports/batch-audit/{batch_id}'],

  ['get', '/api/v1/users/'],
  ['post', '/api/v1/users/'],
  ['get', '/api/v1/users/{user_id}'],
  ['put', '/api/v1/users/{user_id}'],
  ['put', '/api/v1/users/{user_id}/password'],
]

describe('SA-14: OpenAPI contract', () => {
  it.each(ROUTES)(
    'SA-14: %s %s is documented by the backend',
    (method, path) => {
      expect(operation(method, path)).toBeTruthy()
    },
  )

  it('SA-14: list responses keep the pagination envelope the client parses', () => {
    const schema = responseSchema(operation('get', '/api/v1/products/'))

    expect(Object.keys(schema.properties ?? {})).toEqual(
      expect.arrayContaining(['success', 'data', 'pagination']),
    )

    const pagination = resolveSchema(schema.properties?.pagination)

    expect(Object.keys(pagination.properties ?? {})).toEqual(
      expect.arrayContaining([
        'page',
        'page_size',
        'total_items',
        'total_pages',
        'has_next',
        'has_previous',
      ]),
    )
  })

  it('SA-14: the B5 filters of sales and losses are documented as query params', () => {
    const expectations: ReadonlyArray<[string, readonly string[]]> = [
      [
        '/api/v1/sales/',
        [
          'customer_id',
          'user_id',
          'payment_method',
          'payment_status',
          'start_date',
          'end_date',
        ],
      ],
      [
        '/api/v1/losses/',
        ['product_id', 'reason', 'user_id', 'start_date', 'end_date'],
      ],
    ]

    for (const [path, names] of expectations) {
      const parameters = operation('get', path).parameters ?? []

      for (const name of names) {
        expect(
          parameters.some(
            (parameter) => parameter.in === 'query' && parameter.name === name,
          ),
          `${path} missing query parameter ${name}`,
        ).toBe(true)
      }
    }
  })

  it('SA-14: create requests expose the fields the forms send', () => {
    const expectations: ReadonlyArray<[string, string, readonly string[]]> = [
      [
        'post',
        '/api/v1/products/',
        [
          'category_id',
          'name',
          'description',
          'sku_or_barcode',
          'unit_of_measure',
          'base_price',
          'min_stock_threshold',
          'is_active',
        ],
      ],
      [
        'post',
        '/api/v1/batches/',
        [
          'product_id',
          'supplier_id',
          'batch_number',
          'initial_quantity',
          'cost_price',
          'selling_price',
          'expiration_date',
          'notes',
        ],
      ],
      [
        'post',
        '/api/v1/sales/',
        ['customer_id', 'payment_method', 'payment_status', 'items'],
      ],
      [
        'post',
        '/api/v1/losses/',
        ['batch_id', 'quantity_lost', 'reason', 'notes'],
      ],
      ['post', '/api/v1/users/', ['username', 'role', 'password']],
      [
        'put',
        '/api/v1/users/{user_id}/password',
        ['password'],
      ],
      [
        'put',
        '/api/v1/users/me/password',
        ['current_password', 'new_password'],
      ],
    ]

    for (const [method, path, fields] of expectations) {
      const schema = requestSchema(operation(method, path))

      expect(
        Object.keys(schema.properties ?? {}),
        `${method.toUpperCase()} ${path}`,
      ).toEqual(expect.arrayContaining([...fields]))
    }

    const saleItems = resolveSchema(
      requestSchema(operation('post', '/api/v1/sales/')).properties?.items,
    )

    expect(Object.keys(resolveSchema(saleItems.items).properties ?? {})).toEqual(
      expect.arrayContaining(['product_id', 'quantity_sold', 'unit_price']),
    )
  })

  it('SA-14: response schemas expose the fields the mappers read', () => {
    const expectations: ReadonlyArray<[string, readonly string[]]> = [
      ['Token', ['access_token', 'token_type']],
      [
        'UserResponse',
        ['id', 'username', 'role', 'created_at'],
      ],
      ['CategoryResponse', ['id', 'name', 'description', 'product_count']],
      [
        'SupplierResponse',
        [
          'id',
          'name',
          'contact_person',
          'phone',
          'email',
          'address',
          'is_active',
          'created_at',
          'batch_count',
          'last_entry_at',
        ],
      ],
      [
        'CustomerResponse',
        [
          'id',
          'name',
          'identification_number',
          'phone',
          'email',
          'address',
          'created_at',
          'purchase_count',
          'last_purchase_at',
          'total_purchased',
        ],
      ],
      [
        'ProductResponse',
        [
          'id',
          'category_id',
          'name',
          'description',
          'sku_or_barcode',
          'unit_of_measure',
          'base_price',
          'min_stock_threshold',
          'is_active',
          'created_at',
          'stock',
        ],
      ],
      [
        'InventoryBatchResponse',
        [
          'id',
          'product_id',
          'supplier_id',
          'batch_number',
          'initial_quantity',
          'current_quantity',
          'cost_price',
          'selling_price',
          'expiration_date',
          'received_date',
          'notes',
          'product_name',
          'supplier_name',
        ],
      ],
      [
        'SaleResponse',
        [
          'id',
          'customer_id',
          'customer_name',
          'user_id',
          'employee_username',
          'payment_method',
          'payment_status',
          'total_amount',
          'sold_at',
          'items',
        ],
      ],
      [
        'SaleDetailResponse',
        [
          'id',
          'sold_at',
          'total_amount',
          'payment_method',
          'payment_status',
          'customer_id',
          'customer_name',
          'user_id',
          'employee_username',
          'items',
        ],
      ],
      [
        'SaleItemDetailResponse',
        [
          'product_id',
          'product_name',
          'batch_id',
          'quantity_sold',
          'unit_price',
          'subtotal',
        ],
      ],
      [
        'LossLogResponse',
        [
          'id',
          'batch_id',
          'quantity_lost',
          'reason',
          'notes',
          'user_id',
          'logged_at',
          'product_name',
          'batch_number',
          'username',
        ],
      ],
      [
        'InventoryTransactionDetailedResponse',
        [
          'id',
          'product_id',
          'product_name',
          'batch_id',
          'batch_number',
          'user_id',
          'username',
          'quantity_changed',
          'transaction_type',
          'sale_id',
          'loss_id',
          'notes',
          'performed_at',
        ],
      ],
      [
        'InventoryTransactionSummaryResponse',
        [
          'total_transactions',
          'incoming_transactions',
          'outgoing_transactions',
          'loss_transactions',
          'adjustment_transactions',
        ],
      ],
      [
        'LowStockItemResponse',
        [
          'product_id',
          'product_name',
          'current_stock',
          'min_threshold',
          'status',
          'category_name',
          'last_entry_at',
        ],
      ],
      [
        'ExpiringBatchResponse',
        [
          'batch_id',
          'product_id',
          'product_name',
          'batch_number',
          'supplier',
          'current_quantity',
          'cost_price',
          'selling_price',
          'expiration_date',
          'days_remaining',
        ],
      ],
      [
        'SalesPerformanceResponse',
        [
          'start_date',
          'end_date',
          'customer_id',
          'total_sales_count',
          'total_revenue',
          'average_sale',
          'sales_records',
        ],
      ],
      [
        'BatchAuditResponse',
        [
          'batch_id',
          'product_name',
          'batch_number',
          'initial_quantity',
          'current_quantity',
          'audit_trail',
        ],
      ],
      [
        'BatchAuditTransactionResponse',
        [
          'performed_at',
          'type',
          'quantity_change',
          'user_id',
          'sale_id',
          'loss_id',
          'notes',
        ],
      ],
    ]

    for (const [name, fields] of expectations) {
      const schema = document.components.schemas[name]

      expect(schema, `missing schema ${name}`).toBeDefined()
      expect(
        Object.keys(schema?.properties ?? {}),
        name,
      ).toEqual(expect.arrayContaining([...fields]))
    }
  })
})
