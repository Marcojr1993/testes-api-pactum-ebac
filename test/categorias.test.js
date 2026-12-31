const assert = require('assert');
const Joi = require('joi');
const { spec } = require('pactum');
const { BASE_URL, fazerLogin, nomeUnico } = require('./helpers');

describe('Categorias - Loja EBAC', () => {
  let token;
  let categoriaCriada;

  before(async () => {
    token = await fazerLogin();
  });

  afterEach(async () => {
    // limpa a categoria criada no teste, se ela ainda existir
    if (categoriaCriada) {
      await spec()
        .delete(`${BASE_URL}/api/deleteCategory/${categoriaCriada}`)
        .withHeaders('Authorization', token);
      categoriaCriada = null;
    }
  });

  async function criarCategoria(nome) {
    const body = await spec()
      .post(`${BASE_URL}/api/addCategory`)
      .withHeaders('Authorization', token)
      .withJson({ name: nome, photo: 'https://example.com/foto.jpg' })
      .expectStatus(200)
      .expectJsonLike({ success: true, message: 'category added' })
      .returns('res.body');
    categoriaCriada = body.data._id;
    return body;
  }

  it('deve criar uma categoria nova', async () => {
    const nome = nomeUnico('Categoria Teste');
    const body = await criarCategoria(nome);

    assert.strictEqual(body.data.name, nome);
    assert.strictEqual(body.data.photo, 'https://example.com/foto.jpg');
    assert.ok(body.data._id, 'categoria criada precisa ter _id');
  });

  it('deve editar a categoria e mostrar o nome novo na lista', async () => {
    const nome = nomeUnico('Categoria Teste');
    const nomeEditado = `${nome} Editada`;
    const body = await criarCategoria(nome);

    await spec()
      .put(`${BASE_URL}/api/editCategory/${body.data._id}`)
      .withHeaders('Authorization', token)
      .withJson({ name: nomeEditado, photo: 'https://example.com/foto2.jpg' })
      .expectStatus(200)
      .expectJsonLike({ success: true, message: 'category updated' });

    const lista = await spec()
      .get(`${BASE_URL}/public/getCategories`)
      .expectStatus(200)
      .returns('res.body');
    const achada = lista.categories.find((c) => c._id === body.data._id);
    assert.ok(achada, 'categoria editada precisa continuar na lista');
    assert.strictEqual(achada.name, nomeEditado);
  });

  it('deve deletar a categoria e ela some da lista', async () => {
    const nome = nomeUnico('Categoria Teste');
    const body = await criarCategoria(nome);

    await spec()
      .delete(`${BASE_URL}/api/deleteCategory/${body.data._id}`)
      .withHeaders('Authorization', token)
      .expectStatus(200)
      .expectJsonLike({ success: true, message: 'category deleted' });
    categoriaCriada = null;

    const lista = await spec()
      .get(`${BASE_URL}/public/getCategories`)
      .expectStatus(200)
      .returns('res.body');
    const achada = lista.categories.find((c) => c._id === body.data._id);
    assert.strictEqual(achada, undefined);

    // deletar de novo tem que dar erro, provando que ja foi excluida
    await spec()
      .delete(`${BASE_URL}/api/deleteCategory/${body.data._id}`)
      .withHeaders('Authorization', token)
      .expectStatus(400)
      .expectJsonLike({ success: false, error: 'invalid category' });
  });

  it('nao deve criar categoria sem nome', async () => {
    await spec()
      .post(`${BASE_URL}/api/addCategory`)
      .withHeaders('Authorization', token)
      .withJson({ photo: 'https://example.com/foto.jpg' })
      .expectStatus(400)
      .expectJsonLike({ success: false, error: 'invalid details' });
  });

  it('contrato da resposta de criar categoria', async () => {
    const nome = nomeUnico('Categoria Contrato');
    const body = await criarCategoria(nome);

    const schema = Joi.object({
      success: Joi.boolean().valid(true).required(),
      message: Joi.string().valid('category added').required(),
      data: Joi.object({
        _id: Joi.string().required(),
        name: Joi.string().valid(nome).required(),
        photo: Joi.string().uri().required(),
        createdAt: Joi.date().iso().required(),
        updatedAt: Joi.date().iso().required()
      }).unknown(true).required()
    });

    const { error } = schema.validate(body);
    assert.strictEqual(error, undefined, error && error.message);
  });
});
