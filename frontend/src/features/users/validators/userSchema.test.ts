import { describe, expect, it } from 'vitest'
import { userFormSchema } from './userSchema'

const createSchema = userFormSchema('create')
const editSchema = userFormSchema('edit')

type Values = Record<string, string>

function errorFor(
  schema: typeof createSchema,
  values: Values,
  field: string,
) {
  const result = schema.safeParse(values)

  if (result.success) {
    return null
  }

  return (
    result.error.issues.find((issue) => issue.path[0] === field)?.message ?? null
  )
}

const VALID_CREATE = {
  username: 'operador',
  role: 'employee',
  password: 'secreto123',
}

describe('userFormSchema (create)', () => {
  it('FR-USR-02: acepta usuario, rol y contraseña válidos', () => {
    expect(createSchema.safeParse(VALID_CREATE).success).toBe(true)
  })

  it('FR-USR-02: exige un usuario de 3 a 50 caracteres', () => {
    expect(
      errorFor(createSchema, { ...VALID_CREATE, username: 'ab' }, 'username'),
    ).toBe('El usuario debe tener al menos 3 caracteres.')

    expect(
      errorFor(
        createSchema,
        { ...VALID_CREATE, username: 'a'.repeat(51) },
        'username',
      ),
    ).toBe('El usuario no puede superar los 50 caracteres.')
  })

  it('FR-USR-02: exige una contraseña de al menos 8 caracteres', () => {
    expect(
      errorFor(
        createSchema,
        { ...VALID_CREATE, password: '1234567' },
        'password',
      ),
    ).toBe('La contraseña debe tener al menos 8 caracteres.')
  })

  it('FR-USR-02: solo acepta los roles admin y employee', () => {
    expect(
      errorFor(createSchema, { ...VALID_CREATE, role: '' }, 'role'),
    ).toBe('Selecciona un rol.')

    expect(
      errorFor(createSchema, { ...VALID_CREATE, role: 'superadmin' }, 'role'),
    ).toBe('Selecciona un rol válido.')

    expect(createSchema.safeParse({ ...VALID_CREATE, role: 'admin' }).success).toBe(
      true,
    )
  })

  it('FR-USR-02: recorta el nombre de usuario', () => {
    const result = createSchema.safeParse({
      ...VALID_CREATE,
      username: '  operador  ',
    })

    expect(result.success && result.data.username).toBe('operador')
  })
})

describe('userFormSchema (edit)', () => {
  it('FR-USR-02: no exige contraseña al editar', () => {
    expect(
      editSchema.safeParse({
        username: 'operador',
        role: 'admin',
        password: '',
      }).success,
    ).toBe(true)
  })
})
