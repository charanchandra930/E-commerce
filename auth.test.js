const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const Cart = require('../models/Cart');

jest.mock('../models/User');
jest.mock('../models/Cart');
jest.mock('../config/db', () => jest.fn()); // Avoid real DB connections

describe('Authentication API Endpoints (Mocked)', () => {
  const mockUser = {
    _id: '65f4ea6eb9d6ff5e4a50f1a1',
    name: 'John Doe',
    email: 'johndoe@example.com',
    role: 'user',
    wishlist: [],
    matchPassword: jest.fn().mockResolvedValue(true),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Should register a new user successfully', async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue(mockUser);
    Cart.create.mockResolvedValue({});

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'John Doe',
        email: 'johndoe@example.com',
        password: 'password123',
      });

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty('token');
    expect(res.body.email).toEqual(mockUser.email);
  });

  test('Should not register a user with duplicate email', async () => {
    User.findOne.mockResolvedValue(mockUser);

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'John Doe',
        email: 'johndoe@example.com',
        password: 'password123',
      });

    expect(res.statusCode).toEqual(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('exists');
  });

  test('Should login registered user and return a token', async () => {
    // Chain mockup for User.findOne().select()
    const findOneMock = {
      select: jest.fn().mockResolvedValue(mockUser),
    };
    User.findOne.mockReturnValue(findOneMock);

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: mockUser.email,
        password: 'password123',
      });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty('token');
  });

  test('Should not login with incorrect password', async () => {
    const wrongUser = {
      ...mockUser,
      matchPassword: jest.fn().mockResolvedValue(false),
    };
    const findOneMock = {
      select: jest.fn().mockResolvedValue(wrongUser),
    };
    User.findOne.mockReturnValue(findOneMock);

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: mockUser.email,
        password: 'wrongpassword',
      });

    expect(res.statusCode).toEqual(401);
    expect(res.body.success).toBe(false);
  });

  test('Should refuse profile request without token', async () => {
    const res = await request(app).get('/api/auth/profile');
    expect(res.statusCode).toEqual(401);
  });
});
