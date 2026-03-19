import type { FastifyInstance } from "fastify";

import { buildServer, Product } from "./index";


describe("Products API", () => {
    let app: FastifyInstance;
    let createdProduct: Product;
    const createProductBody = {
        name: "Test",
        description: "Test desc",
        price: 10,
        category: "books",
        inStock: true
      };

    const updateProductBody = {
        name: "Test1",
        description: "Test desc1",
        price: 101,
        category: "electronics",
        inStock: false
      };


  beforeAll(async () => {
    app = buildServer();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });


  test("should create product successfully", async () => {
    
    const response = await app.inject({
      method: "POST",
      url: "/api/products",
      payload: createProductBody
    });
    const res = response.json();

    expect(response.statusCode).toBe(201);
    expect(res.name).toBe(createProductBody.name);
    expect(res.description).toBe(createProductBody.description);
    expect(res.price).toBe(createProductBody.price);
    expect(res.category).toBe(createProductBody.category);
    expect(res.inStock).toBe(createProductBody.inStock);
    expect(res.id).toBeTruthy();

    createdProduct = res;

  });
  

    test("should get products successfully", async () => {
    
    const response = await app.inject({
      method: "GET",
      url: "/api/products"
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toBeTruthy();

  });

    test("should get product successfully", async () => {
    
    const response = await app.inject({
      method: "GET",
      url: `/api/products/${createdProduct.id}`
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(createdProduct);

  });

    test("should update product successfully", async () => {
    
    const response = await app.inject({
      method: "PUT",
      url: `/api/products/${createdProduct.id}`,
      payload: updateProductBody
    });
    const res = response.json();

    expect(response.statusCode).toBe(200);
    expect(res).toEqual({id: createdProduct.id, ...updateProductBody});

  });

    test("should delete product successfully", async () => {
    
    let response = await app.inject({
      method: "delete",
      url: `/api/products/${createdProduct.id}`
    });

    expect(response.statusCode).toBe(204);
    
    response = await app.inject({
        method: "GET",
        url: `/api/products/${createdProduct.id}`
    });
    
    expect(response.statusCode).toBe(404);
  });
});
