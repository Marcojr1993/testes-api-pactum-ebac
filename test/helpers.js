require('dotenv').config();
const { spec, request } = require('pactum');

const BASE_URL = process.env.BASE_URL || 'https://lojaebac.ebaconline.art.br';
request.setDefaultTimeout(30000);

async function fazerLogin() {
  const token = await spec()
    .post(`${BASE_URL}/public/authUser`)
    .withJson({ email: process.env.EMAIL, password: process.env.SENHA })
    .expectStatus(200)
    .expectJsonLike({ success: true, message: 'login successfully' })
    .returns('data.token');
  return token;
}

function nomeUnico(prefixo) {
  return `${prefixo} ${Date.now()}`;
}

module.exports = { BASE_URL, fazerLogin, nomeUnico };
