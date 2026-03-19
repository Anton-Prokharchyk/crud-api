import fastifyEnv from '@fastify/env';
import { randomUUID } from 'crypto';
import Fastify from 'fastify';
import { z } from 'zod';

type UUID = `${string}-${string}-${string}-${string}-${string}`;


type Product = {
  id: UUID;
  name: string;
  description: string;
  price: number;
  category: z.infer<typeof Category>;
  inStock: boolean;
}

type CreateProductDto = Omit<Product, 'id'>;
type UpdateProductDto = CreateProductDto;

const isValidUUID = (uuid: UUID) => {
    const regex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return regex.test(uuid);
}

const db: Product[] = [
    {id: randomUUID(), name: 'product1',  description: 'description1', price: 100, category: 'books', inStock: true},
    {id: randomUUID(), name: 'product2',  description: 'description2', price: 100, category: 'books', inStock: true}
];

const fastify = Fastify({
    logger: true
})
// .withTypeProvider<ZodTypeProvider>();

// fastify.setValidatorCompiler(validatorCompiler);
// fastify.setSerializerCompiler(serializerCompiler);

const Category = z.enum([
  'books',
  'clothes',
  'electronics'
],{message: 'category must be books, clothes or electronics'})

const CreateProductSchema = z.object({
name: z.any()
    .refine(v => v !== undefined && v !== null, "name required")
    .pipe(z.string({ message: "name must be text" })),

  description: z.any()
    .refine(v => v !== undefined && v !== null, "description required")
    .pipe(z.string({ message: "description must be text" })),

  price: z.any()
    .refine(v => v !== undefined && v !== null, "price required")
    .pipe(
      z.number({ message: "price must be a number" })
        .positive("price must be positive number")
    ),

  category: Category,

  inStock: z.any()
    .refine(v => v !== undefined && v !== null, "inStock is required")
    .pipe(z.boolean({ message: "inStock must be boolean" })),

});

const UpdateProductSchema = CreateProductSchema.extend({});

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

fastify.get('/api/products', async (request, reply): Promise<void> => {
    return reply.status(200).send(db);
})
fastify.post<{ Body: CreateProductDto }>('/api/products',
   async ({ body }, reply) => {
    const result = CreateProductSchema.safeParse(body);
    if (!result.success) {
      return reply.status(400).send(result.error?.issues.map(issue => issue.message).join(', '));
    }

    const newItem : Product = {...body, id: randomUUID()};
    db.push(newItem);
    return reply.status(201).send(newItem);
})
fastify.put<{ Body: UpdateProductDto, Params: { id: UUID } }>('/api/products/:id',
  async ({ body, params }, reply) => {
    const { id } = params;

    const result = UpdateProductSchema.safeParse(body);
    if (!result.success) {
      return reply.status(400).send(result.error?.issues.map(issue => issue.message).join(', '));
    }

    if(!isValidUUID(id)) return reply.status(400).send('Invalid UUID');
    const itemIndex = db.findIndex(item => item.id === id);
    if(itemIndex < 0) return reply.status(404).send('Product not found');
    const updatedItem = { id, ...body };
    db[itemIndex] = updatedItem;
    return reply.status(200).send({ updatedItem });
})
fastify.delete<{Params: { id: UUID }}>('/api/products/:id', async ({ params: { id }}, reply) => {
    if(!isValidUUID(id)) return reply.status(400).send('Invalid UUID');
    const itemIndex = db.findIndex(item => item.id === id);
    if(!itemIndex) return reply.status(404).send('Product not found');
    db.splice(itemIndex, 1);
    return reply.status(204).send();
})
fastify.get<{Params: { id: UUID }}>('/api/products/:id', async ({ params: { id }}, reply) => {
    const item = db.find(item => item.id === id);
    if(!isValidUUID(id)) return reply.status(400).send('Invalid UUID');
    if(!item) return reply.status(404).send('Product not found');
    return reply.status(200).send(item);
})
fastify.setNotFoundHandler((request, reply) => {
  return reply.code(404).send({
    error: 'Not Found',
    message: `The route ${request.url} does not exist.`,
    statusCode: 404
  });
});
fastify.setErrorHandler((error, request, reply) => {
  request.log.error(error);
  return reply.status(500).send({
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