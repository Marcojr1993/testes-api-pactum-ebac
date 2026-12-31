const assert = require('assert');
const Joi = require('joi');
const { spec } = require('pactum');
const { BASE_URL, fazerLogin, nomeUnico } = require('./helpers');

describe('Produtos - Loja EBAC', () => {
  let token;
  let categoriaCriada;
  let produtoCriado;

  before(async () => {
    token = await fazerLogin();
  });

  afterEach(async () => {
    if (produtoCriado) {
      await spec()
        .delete(`${BASE_URL}/api/deleteProduct/${produtoCriado}`)
        .withHeaders('Authorization', token);
      produtoCriado = null;
    }
    if (categoriaCriada) {
      await spec()
        .delete(`${BASE_URL}/api/deleteCategory/${categoriaCriada}`)
        .withHeaders('Authorization', token);
      categoriaCriada = null;
    }
  });

  async function criarCategoria() {
    const body = await spec()
      .post(`${BASE_URL}/api/addCategory`)
      .withHeaders('Authorization', token)
      .withJson({ name: nomeUnico('Categoria do Produto'), photo: 'https://example.com/foto.jpg' })
      .expectStatus(200)
      .returns('res.body');
    categoriaCriada = body.data._id;
    return body.data._id;
  }

  async function criarProduto(nome, preco) {
    const categoriaId = await criarCategoria();
    const body = await spec()
      .post(`${BASE_URL}/api/addProduct`)
      .withHeaders('Authorization', token)
      .withJson({
        name: nome,
        price: preco,
        quantity: 5,
        categories: [categoriaId],
        description: 'Produto de teste automatizado',
        photos: ['https://example.com/produto.jpg'],
        popular: false,
        visible: true
      })
      .expectStatus(200)
      .expectJsonLike({ success: true, message: 'product added' })
      .returns('res.body');
    produtoCriado = body.data._id;
    return body;
  }

  it('deve criar um produto novo', async () => {
    const nome = nomeUnico('Produto Teste');
    const body = await criarProduto(nome, 99.9);

    assert.strictEqual(body.data.name, nome);
    assert.strictEqual(body.data.price, 99.9);
    assert.strictEqual(body.data.quantity, 5);
    assert.ok(body.data._id, 'produto criado precisa ter _id');
  });

  it('deve editar o produto e mostrar o valor novo na lista', async () => {
    const nome = nomeUnico('Produto Teste');
    const nomeEditado = `${nome} Editado`;
    const body = await criarProduto(nome, 99.9);

    await spec()
      .put(`${BASE_URL}/api/editProduct/${body.data._id}`)
      .withHeaders('Authorization', token)
      .withJson({ name: nomeEditado, price: 79.9 })
      .expectStatus(200)
      .expectJsonLike({ success: true, message: 'product updated' });

    const lista = await spec()
      .get(`${BASE_URL}/public/getProducts`)
      .expectStatus(200)
      .returns('res.body');
    const achado = lista.products.find((p) => p._id === body.data._id);
    assert.ok(achado, 'produto editado precisa continuar na lista');
    assert.strictEqual(achado.name, nomeEditado);
    assert.strictEqual(achado.price, 79.9);
  });

  it('deve deletar o produto e ele some da lista', async () => {
    const nome = nomeUnico('Produto Teste');
    const body = await criarProduto(nome, 99.9);

    await spec()
      .delete(`${BASE_URL}/api/deleteProduct/${body.data._id}`)
      .withHeaders('Authorization', token)
      .expectStatus(200)
      .expectJsonLike({ success: true, message: 'product deleted' });
    produtoCriado = null;

    const lista = await spec()
      .get(`${BASE_URL}/public/getProducts`)
      .expectStatus(200)
      .returns('res.body');
    const achado = lista.products.find((p) => p._id === body.data._id);
    assert.strictEqual(achado, undefined);

    await spec()
      .delete(`${BASE_URL}/api/deleteProduct/${body.data._id}`)
      .withHeaders('Authorization', token)
      .expectStatus(400)
      .expectJsonLike({ success: false, error: 'invalid product' });
  });

  it('nao deve criar produto sem os dados obrigatorios', async () => {
    await spec()
      .post(`${BASE_URL}/api/addProduct`)
      .withHeaders('Authorization', token)
      .withJson({})
      .expectStatus(400)
      .expectJsonLike({ success: false, error: 'invalid details' });
  });

  it('contrato da resposta de criar produto', async () => {
    const nome = nomeUnico('Produto Contrato');
    const body = await criarProduto(nome, 49.9);

    const schema = Joi.object({
      success: Joi.boolean().valid(true).required(),
      message: Joi.string().valid('product added').required(),
      data: Joi.object({
        _id: Joi.string().required(),
        name: Joi.string().valid(nome).required(),
        price: Joi.number().valid(49.9).required(),
        quantity: Joi.number().required(),
        categories: Joi.array().items(Joi.string()).min(1).required(),
        description: Joi.string().required(),
        photos: Joi.array().items(Joi.string().uri()).required(),
        popular: Joi.boolean().required(),
        visible: Joi.boolean().required(),
        createdAt: Joi.date().iso().required()
      }).unknown(true).required()
    });

    const { error } = schema.validate(body);
    assert.strictEqual(error, undefined, error && error.message);
  });
});
