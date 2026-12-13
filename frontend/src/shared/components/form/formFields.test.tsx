import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CheckboxField } from './CheckboxField'
import { SelectField } from './SelectField'
import { TextareaField } from './TextareaField'
import { TextField } from './TextField'

describe('TextField', () => {
  it('FR-UI-06: asocia la etiqueta al campo', () => {
    render(<TextField label="Nombre" />)

    expect(screen.getByLabelText('Nombre')).toBeInTheDocument()
  })

  it('FR-UI-04: muestra el error por campo y lo enlaza con aria', () => {
    render(<TextField label="Nombre" error="El nombre es obligatorio." />)

    const input = screen.getByLabelText('Nombre')

    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('El nombre es obligatorio.')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'El nombre es obligatorio.',
    )
  })

  it('FR-UI-04: sin error no anuncia nada', () => {
    render(<TextField label="Nombre" />)

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).not.toHaveAttribute('aria-invalid')
  })

  it('FR-UI-06: respeta el id recibido y el estado deshabilitado', () => {
    render(<TextField label="Buscar" id="buscador" disabled />)

    const input = screen.getByLabelText('Buscar')

    expect(input).toHaveAttribute('id', 'buscador')
    expect(input).toBeDisabled()
  })
})

describe('SelectField', () => {
  it('FR-UI-06: asocia la etiqueta y muestra las opciones', () => {
    render(
      <SelectField label="Rol" defaultValue="employee">
        <option value="admin">Administrador</option>
        <option value="employee">Empleado</option>
      </SelectField>,
    )

    expect(screen.getByLabelText('Rol')).toHaveValue('employee')
    expect(
      screen.getByRole('option', { name: 'Administrador' }),
    ).toBeInTheDocument()
  })

  it('FR-UI-04: enlaza el error con el campo', () => {
    render(
      <SelectField label="Rol" error="Selecciona un rol.">
        <option value="">Selecciona</option>
      </SelectField>,
    )

    expect(screen.getByLabelText('Rol')).toHaveAccessibleDescription(
      'Selecciona un rol.',
    )
  })
})

describe('TextareaField', () => {
  it('FR-UI-06: asocia la etiqueta al área de texto', () => {
    render(<TextareaField label="Notas" />)

    expect(screen.getByLabelText('Notas').tagName).toBe('TEXTAREA')
  })

  it('FR-UI-04: muestra el error y lo enlaza', () => {
    render(<TextareaField label="Notas" error="Demasiado largo." />)

    expect(screen.getByLabelText('Notas')).toHaveAccessibleDescription(
      'Demasiado largo.',
    )
  })
})

describe('CheckboxField', () => {
  it('FR-UI-06: asocia la etiqueta y la descripción', () => {
    render(
      <CheckboxField
        label="Producto activo"
        description="Los inactivos no se venden."
      />,
    )

    const checkbox = screen.getByLabelText('Producto activo')

    expect(checkbox).not.toBeChecked()
    expect(checkbox).toHaveAccessibleDescription('Los inactivos no se venden.')
  })

  it('FR-UI-04: añade el error a la descripción accesible', () => {
    render(
      <CheckboxField
        label="Aceptar términos"
        description="Necesario para continuar."
        error="Debes aceptar los términos."
      />,
    )

    const checkbox = screen.getByLabelText('Aceptar términos')

    expect(checkbox).toHaveAttribute('aria-invalid', 'true')
    expect(checkbox).toHaveAccessibleDescription(
      'Debes aceptar los términos. Necesario para continuar.',
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Debes aceptar los términos.',
    )
  })
})
