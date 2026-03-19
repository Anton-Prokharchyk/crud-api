import fastifyEnv from '@fastify/env';
import { randomUUID } from 'crypto';
import Fastify from 'fastify';

type UUID = `${string}-${string}-${string}-${string}-${string}`;

type Product = {
  id: UUID;
  name: string;
  description: string;
  price: number;
  category: Category;
  inStock: boolean;
}

type CreateProductDto = Omit<Product, 'id'>;
type UpdateProductDto = Product;

enum Category {
  Books = 'books',
  Clothes = 'clothes',
  Electronics = 'electronics'
}

const isValidUUID = (uuid: UUID) => {
    const regex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return regex.test(uuid);
}

const db = [
    {id: randomUUID(), name: 'product1',  description: 'description1', price: 100, category: 'books', inStock: true},
    {id: randomUUID(), name: 'product2',  description: 'description2', price: 100, category: 'books', inStock: true}
];

const fastify = Fastify({
    logger: true
})


interface AppConfig {
  PORT: string;
  NODE_ENV: string;
}

declare module 'fastify' {
  interface FastifyInstance {
    config: AppConfig;
  }
}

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

fastify.get('/api/products', async (request, reply) => {
    reply.status(200).send(db);
})
fastify.post<{ Body: CreateProductDto }>('/api/products', async ({ body }, reply) => {
    if(!body) return reply.status(400).send('Missing body');
    const newItem : Product = {...body, id: randomUUID()};
    db.push(newItem);
    reply.status(201).send(newItem);
})
fastify.put<{ Body: UpdateProductDto }>('/api/products/:id', async ({ body }, reply) => {
    const { id } = body;
    if(!isValidUUID(id)) return reply.status(400).send('Invalid UUID');
    const itemIndex = db.findIndex(item => item.id === id);
    if(!itemIndex) return reply.status(404).send('Product not found');
    const updatedItem = body;
    db[itemIndex] = updatedItem;
    reply.status(200).send({ updatedItem });
})
fastify.delete<{Params: { id: UUID }}>('/api/products/:id', async ({ params: { id }}, reply) => {
    if(!isValidUUID(id)) return reply.status(400).send('Invalid UUID');
    const itemIndex = db.findIndex(item => item.id === id);
    if(!itemIndex) return reply.status(404).send('Product not found');
    db.splice(itemIndex, 1);
    reply.status(204).send();
})
fastify.get<{Params: { id: UUID }}>('/api/products/:id', async ({ params: { id }}, reply) => {
    const item = db.find(item => item.id === id);
    if(!isValidUUID(id)) return reply.status(400).send('Invalid UUID');
    if(!item) return reply.status(404).send('Product not found');
    reply.status(200).send(item);
})
fastify.setNotFoundHandler((request, reply) => {
  reply.code(404).send({
    error: 'Not Found',
    message: `The route ${request.url} does not exist.`,
    statusCode: 404
  });
});
fastify.setErrorHandler((error, request, reply) => {
  request.log.error(error);
  reply.status(500).send({
    message: 'Internal Server Error'
  });
});

const start = async () => {
  try {
    await fastify.listen({ port: PORT });
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  };
};
start();