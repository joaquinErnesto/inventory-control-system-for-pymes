import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/errors'
import { DataTable, type DataTableColumn } from './DataTable'

type Row = { id: number; name: string }

const columns: DataTableColumn<Row>[] = [
  { id: 'name', header: 'Nombre', sortable: true, cell: (row) => row.name },
]

const row: Row = { id: 1, name: 'Fila uno' }

const baseProps = {
  caption: 'Tabla de prueba',
  columns,
  rows: [row],
  getRowId: (item: Row) => item.id,
  isLoading: false,
  isError: false,
  onRetry: vi.fn(),
  emptyTitle: 'Sin datos',
  sort: { field: 'name', order: 'asc' as const },
  onSort: vi.fn(),
  pagination: {
    page: 1,
    pageSize: 20,
    totalItems: 1,
    totalPages: 1,
    hasNext: false,
    hasPrevious: false,
  },
  onPageChange: vi.fn(),
}

describe('DataTable', () => {
  it('FR-UI-01: renderiza cabeceras y filas con la identidad recibida', () => {
    render(<DataTable {...baseProps} />)

    expect(
      screen.getByRole('columnheader', { name: 'Nombre' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Fila uno')).toBeInTheDocument()
    expect(screen.getByRole('table')).toHaveAccessibleName('Tabla de prueba')
  })

  it('FR-UI-02: muestra un skeleton durante la carga', () => {
    render(<DataTable {...baseProps} isLoading />)

    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText('Fila uno')).not.toBeInTheDocument()
  })

  it('FR-UI-02: muestra el vacío con su copy y acción', async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()

    render(
      <DataTable
        {...baseProps}
        rows={[]}
        emptyTitle="Sin datos"
        emptyAction={
          <button type="button" onClick={onAction}>
            Actualizar
          </button>
        }
      />,
    )

    expect(screen.getByText('Sin datos')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Actualizar' }))

    expect(onAction).toHaveBeenCalledTimes(1)
  })

  it('FR-UI-02: muestra el rango y el total real de la paginación', () => {
    render(
      <DataTable
        {...baseProps}
        pagination={{
          page: 2,
          pageSize: 20,
          totalItems: 45,
          totalPages: 3,
          hasNext: true,
          hasPrevious: true,
        }}
      />,
    )

    expect(screen.getByText('Mostrando 21–40 de 45')).toBeInTheDocument()
  })

  it('FR-UI-02: muestra el error traducido y reintenta', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <DataTable
        {...baseProps}
        isError
        error={new ApiError('http', 500, 'boom')}
        onRetry={onRetry}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ocurrió un error en el servidor. Inténtalo de nuevo.',
    )

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('FR-UI-03: expone aria-sort y notifica el campo a ordenar', async () => {
    const user = userEvent.setup()
    const onSort = vi.fn()

    render(<DataTable {...baseProps} onSort={onSort} />)

    expect(
      screen.getByRole('columnheader', { name: 'Nombre' }),
    ).toHaveAttribute('aria-sort', 'ascending')

    await user.click(screen.getByRole('button', { name: 'Nombre' }))

    expect(onSort).toHaveBeenCalledWith('name')
  })

  it('FR-UI-03: no ofrece orden en columnas no ordenables', () => {
    render(
      <DataTable
        {...baseProps}
        columns={[
          ...columns,
          { id: 'readonly', header: 'Solo lectura', cell: () => 'valor' },
        ]}
      />,
    )

    expect(
      screen.queryByRole('button', { name: 'Solo lectura' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: 'Solo lectura' }),
    ).not.toHaveAttribute('aria-sort')
  })

  it('FR-UI-03: la paginación pide la página anterior y siguiente', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()

    render(
      <DataTable
        {...baseProps}
        pagination={{
          page: 2,
          pageSize: 20,
          totalItems: 45,
          totalPages: 3,
          hasNext: true,
          hasPrevious: true,
        }}
        onPageChange={onPageChange}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Página siguiente' }))
    await user.click(screen.getByRole('button', { name: 'Página anterior' }))

    expect(onPageChange).toHaveBeenNthCalledWith(1, 3)
    expect(onPageChange).toHaveBeenNthCalledWith(2, 1)
  })

  it('FR-UI-03: ofrece páginas numeradas y marca la página actual', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()

    render(
      <DataTable
        {...baseProps}
        pagination={{
          page: 2,
          pageSize: 20,
          totalItems: 45,
          totalPages: 3,
          hasNext: true,
          hasPrevious: true,
        }}
        onPageChange={onPageChange}
      />,
    )

    expect(screen.getByRole('button', { name: 'Página 1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Página 2' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('button', { name: 'Página 3' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Página 3' }))

    expect(onPageChange).toHaveBeenCalledWith(3)
  })

  it('FR-UI-03: con muchas páginas muestra una ventana alrededor de la actual', () => {
    render(
      <DataTable
        {...baseProps}
        pagination={{
          page: 6,
          pageSize: 20,
          totalItems: 200,
          totalPages: 10,
          hasNext: true,
          hasPrevious: true,
        }}
      />,
    )

    for (const pageNumber of [4, 5, 6, 7, 8]) {
      expect(
        screen.getByRole('button', { name: `Página ${pageNumber}` }),
      ).toBeInTheDocument()
    }

    expect(
      screen.queryByRole('button', { name: 'Página 1' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Página 10' }),
    ).not.toBeInTheDocument()
  })

  it('FR-UI-02: el skeleton conserva la estructura de la tabla', () => {
    render(
      <DataTable
        {...baseProps}
        isLoading
        skeletonRows={3}
        columns={[
          ...columns,
          { id: 'extra', header: 'Extra', cell: () => 'valor' },
        ]}
      />,
    )

    const table = screen.getByRole('table')
    const rows = within(table).getAllByRole('row')

    // Header + 3 skeleton rows, each keeping both columns.
    expect(rows).toHaveLength(4)
    expect(within(rows[0]).getAllByRole('columnheader')).toHaveLength(2)
    expect(within(rows[1]).getAllByRole('cell')).toHaveLength(2)
  })

  it('FR-UI-02: anuncia la actualización sin desmontar las filas', () => {
    render(<DataTable {...baseProps} isRefreshing />)

    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('Actualizando…')
    expect(screen.getByText('Fila uno')).toBeInTheDocument()
  })
})
