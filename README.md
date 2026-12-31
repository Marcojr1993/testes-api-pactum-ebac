# Testes de API - Loja EBAC (Modulo 24)

Exercicio do modulo 24 da EBAC: testes de API com PactumJS na Loja EBAC,
cobertura de Categorias e Produtos e teste de contrato com Joi.

## Pre-requisitos

- Node.js instalado

## Como rodar

1. Instale as dependencias:

```bash
npm install
```

2. Copie o arquivo de exemplo para `.env` e coloque o email e a senha
   do usuario de teste da loja:

```bash
copy .env.example .env
```

No Linux ou Mac o comando e `cp .env.example .env`.

3. Rode os testes:

```bash
npm test
```

4. Para gerar o relatorio em HTML:

```bash
npm run test:relatorio
```

O relatorio fica na pasta `relatorio`, e so abrir o `index.html` no navegador.

## Cenarios testados

Categorias:
- criar categoria nova conferindo nome, foto e id retornados
- editar a categoria e conferir o nome novo na lista publica
- deletar a categoria, conferir que sumiu da lista e que deletar de novo da erro
- nao criar categoria sem nome, conferindo a mensagem de erro
- contrato da resposta de criar categoria com Joi

Produtos:
- criar produto novo conferindo nome, preco, quantidade e id retornados
- editar o produto e conferir nome e preco novos na lista publica
- deletar o produto, conferir que sumiu da lista e que deletar de novo da erro
- nao criar produto sem os dados obrigatorios, conferindo a mensagem de erro
- contrato da resposta de criar produto com Joi

Cada teste cria o proprio dado com nome unico e apaga no final,
para nao sujar a loja nem depender de outro teste.
