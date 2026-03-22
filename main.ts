import fastifyEnv from '@fastify/env';

import { buildServer } from "./server.js";

const start = async () => {
  try {
    
    const fastify = buildServer();
    const schema = {
  type: 'object',
  required: ['PORT'],
  properties: {
    PORT: { type: 'string', default: '4000' },
  }
}

const options = {
    schema,
    dotenv: true
}

    await fastify.register(fastifyEnv, options)
    const PORT = Number(fastify.config.PORT);
    await fastify.listen({ port: PORT });
  } catch (err) {
    console.error(err)
    process.exit(1)
  };
};
start();