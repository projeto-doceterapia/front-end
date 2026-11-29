import { describe, expect, it } from 'vitest'
import { detectarCampoCliente, filtrarClientes, ordenarClientes } from './clientePickerUtils'

const CLIENTES = [
  { idCliente: 1, nome: 'Cliente B', status: 'ATIVO', totalPedidos: 2, telefone: '+55 11 90000-0001', cep: '01001000', endereco: 'Rua Exemplo, 10' },
  { idCliente: 2, nome: 'Cliente Inativo', status: 'INATIVO', totalPedidos: 9, telefone: '+55 11 90000-0002' },
  { idCliente: 3, nome: 'Cliente A', status: 'ATIVO', totalPedidos: 5, endereco: 'Avenida Teste, 20' },
  { idCliente: 4, nome: 'Ângela Exemplo', status: 'ATIVO', totalPedidos: 2 },
]

const nomes = (lista) => lista.map((cliente) => cliente.nome)

describe('ordenarClientes', () => {
  it('põe os ativos com mais pedidos primeiro e os inativos no fim', () => {
    expect(nomes(ordenarClientes(CLIENTES))).toEqual(['Cliente A', 'Ângela Exemplo', 'Cliente B', 'Cliente Inativo'])
  })
})

describe('filtrarClientes', () => {
  it('devolve todos com o termo vazio', () => {
    expect(filtrarClientes(CLIENTES, '  ')).toHaveLength(4)
  })

  it.each([
    ['nome sem acento', 'angela', ['Ângela Exemplo']],
    ['telefone', '90000-0001', ['Cliente B']],
    ['CEP', '01001-000', ['Cliente B']],
    ['endereço', 'Rua Exemplo', ['Cliente B']],
    ['endereço sem caixa', 'avenida teste', ['Cliente A']],
    ['nada', 'zzz', []],
  ])('encontra por %s', (_caso, termo, esperado) => {
    expect(nomes(filtrarClientes(CLIENTES, termo))).toEqual(esperado)
  })
})

describe('detectarCampoCliente', () => {
  it.each([
    ['01001000', 'cep', '01001000'],
    ['01001-000', 'cep', '01001000'],
    ['11900000001', 'telefone', '11900000001'],
    ['(11) 90000-0001', 'telefone', '(11) 90000-0001'],
    ['5511900000001', 'telefone', '5511900000001'],
    ['12345', 'nome', '12345'],
    ['55119000000012', 'nome', '55119000000012'],
    ['Avenida Exemplo', 'endereco', 'Avenida Exemplo'],
    ['av. Teste', 'endereco', 'av. Teste'],
    ['Praça da Sé', 'endereco', 'Praça da Sé'],
    ['Casa 12', 'endereco', 'Casa 12'],
    ['Cliente Exemplo', 'nome', 'Cliente Exemplo'],
    ['Ruana Teste', 'nome', 'Ruana Teste'],
  ])('%s vai para %s', (texto, campo, valor) => {
    expect(detectarCampoCliente(texto)).toEqual({ campo, valor })
  })
})
