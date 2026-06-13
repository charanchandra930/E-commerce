const request = require('supertest');
const app = require('../server');
const Product = require('../models/Product');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

jest.mock('../models/Product');
jest.mock('../models/User');
jest.mock('../config/db', () => jest.fn());

describe('Product API Endpoints (Mocked)', () => {
  const mockProduct = {
    _id: '65f4ea6eb9d6ff5e4a50f222',
    title: 'Test Earbuds',
    price: 99.99,
    description: 'Noise cancellation earbuds',
    brand: 'TestBrand',
    category: 'Audio',
    stock: 10,
    rating: 4.5,
    numReviews: 1,
  };

  const adminToken = jwt.sign({ id: 'adminid' }, 'supersecretjwtkey123!');
  const userToken = jwt.sign({ id: 'userid' }, 'supersecretjwtkey123!');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Should create a product as admin', async () => {
    // Mock user identification in middleware
    User.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue({ _id: 'adminid', role: 'admin', name: 'Admin User' }),
    });

    // Mock save
    Product.prototype.save = jest.fn().mockResolvedValue(mockProduct);

    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Test Earbuds',
        price: 99.99,
        description: 'Noise cancellation earbuds',
        brand: 'TestBrand',
        category: 'Audio',
        stock: 10,
      });

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.product.title).toEqual(mockProduct.title);
  });

  test('Should refuse product creation for normal user', async () => {
    User.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue({ _id: 'userid', role: 'user', name: 'Normal User' }),
    });

    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: 'Illegal Laptop',
        price: 999.99,
        description: 'Laptop description',
        brand: 'Brand',
        category: 'Electronics',
        stock: 5,
      });

    expect(res.statusCode).toEqual(403);
    expect(res.body.success).toBe(false);
  });

  test('Should get all products listing with pagination', async () => {
    Product.countDocuments.mockResolvedValue(1);
    Product.find.mockReturnValue({
      sort: jest.fn().mockReturnValue({
        limit: jest.fn().mockReturnValue({
          skip: jest.fn().mockResolvedValue([mockProduct]),
        }),
      }),
    });

    const res = await request(app).get('/api/products');
    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.products[0].title).toEqual(mockProduct.title);
  });

  test('Should fetch single product detail by ID', async () => {
    Product.findById.mockResolvedValue(mockProduct);

    const res = await request(app).get(`/api/products/${mockProduct._id}`);
    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.product.title).toEqual(mockProduct.title);
  });

  test('Should fail if product ID is not found', async () => {
    Product.findById.mockResolvedValue(null);

    const res = await request(app).get('/api/products/65f4ea6eb9d6ff5e4a50f999');
    expect(res.statusCode).toEqual(404);
  });
});
