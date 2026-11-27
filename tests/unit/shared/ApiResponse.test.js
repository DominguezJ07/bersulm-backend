import { ApiResponse } from '../../../src/shared/domain/ApiResponse.js';

describe('ApiResponse (shared)', () => {
  it('success(data) → 200 sin message', () => {
    const { statusCode, body } = ApiResponse.success({ id: 1 });
    expect(statusCode).toBe(200);
    expect(body).toEqual({ success: true, data: { id: 1 } });
    expect(body.message).toBeUndefined();
  });

  it("success(data, 200, 'x') → message 'x'", () => {
    const { statusCode, body } = ApiResponse.success({ id: 1 }, 200, 'x');
    expect(statusCode).toBe(200);
    expect(body).toEqual({
      success: true,
      data: { id: 1 },
      message: 'x'
    });
  });

  it("success(data, 'x') → statusCode 200 y message 'x' (defensa)", () => {
    const { statusCode, body } = ApiResponse.success({ id: 1 }, 'x');
    expect(statusCode).toBe(200);
    expect(body).toEqual({
      success: true,
      data: { id: 1 },
      message: 'x'
    });
  });

  it("created(data, 'y') → 201 con message", () => {
    const { statusCode, body } = ApiResponse.created({ id: 2 }, 'y');
    expect(statusCode).toBe(201);
    expect(body).toEqual({
      success: true,
      data: { id: 2 },
      message: 'y'
    });
  });

  it('noContent() → 204 y body null', () => {
    const { statusCode, body } = ApiResponse.noContent();
    expect(statusCode).toBe(204);
    expect(body).toBeNull();
  });

  it('error(message, 400) → 400 con message', () => {
    const { statusCode, body } = ApiResponse.error('Bad Request', 400);
    expect(statusCode).toBe(400);
    expect(body).toEqual({ success: false, message: 'Bad Request' });
  });

  it('paginated(data, page, limit, total) → 200 con pagination', () => {
    const { statusCode, body } = ApiResponse.paginated(['a', 'b'], 1, 10, 2);
    expect(statusCode).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data).toEqual(['a', 'b']);
    expect(body.pagination).toEqual({ page: 1, limit: 10, total: 2, totalPages: 1 });
  });
});
