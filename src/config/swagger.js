import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Bersulm API',
      version: '1.0.0',
      description: 'Backend REST API para BERSULM — app de barbería premium'
    },
    servers: [{ url: '/api/v1', description: 'API v1' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
            code: { type: 'string' }
          }
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: { type: 'object' }
          }
        },
        User: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            name: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string' },
            role: { type: 'string', enum: ['client', 'admin'] }
          }
        },
        Service: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            name: { type: 'string' },
            description: { type: 'string' },
            price: { type: 'number' },
            durationMin: { type: 'integer' },
            icon: { type: 'string' },
            category: { type: 'string' },
            isActive: { type: 'boolean' },
            order: { type: 'integer' }
          }
        },
        Appointment: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            userId: { type: 'string' },
            serviceId: { type: 'string' },
            date: { type: 'string' },
            time: { type: 'string' },
            status: { type: 'string', enum: ['confirmed', 'cancelled', 'completed'] },
            notes: { type: 'string' },
            totalPrice: { type: 'number' }
          }
        },
        GalleryItem: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            imageUrl: { type: 'string' },
            title: { type: 'string' },
            category: { type: 'string' },
            isActive: { type: 'boolean' },
            order: { type: 'integer' }
          }
        },
        Raffle: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            month: { type: 'string' },
            status: { type: 'string', enum: ['active', 'completed', 'cancelled'] },
            isTest: { type: 'boolean' },
            raffleDate: { type: 'string', format: 'date-time' },
            prize: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                description: { type: 'string' },
                images: { type: 'array', items: { type: 'string' } }
              }
            },
            winner: {
              type: 'object',
              nullable: true,
              properties: {
                participantId: { type: 'string' },
                name: { type: 'string' },
                userId: { type: 'string', nullable: true }
              }
            },
            draw: {
              type: 'object',
              nullable: true,
              properties: {
                spunAt: { type: 'string', format: 'date-time' },
                spunBy: { type: 'string' },
                winnerIndex: { type: 'integer' },
                poolSnapshot: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      participantId: { type: 'string' },
                      name: { type: 'string' }
                    }
                  }
                }
              }
            },
            phase: { type: 'string', enum: ['scheduled', 'ready', 'completed', 'cancelled'] },
            participantCount: { type: 'integer' }
          }
        },
        LoyaltyCard: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            userId: { type: 'string' },
            visits: { type: 'integer' },
            totalVisits: { type: 'integer' },
            status: { type: 'string', enum: ['active', 'reward_pending', 'claimed'] }
          }
        },
        Reward: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            name: { type: 'string' },
            description: { type: 'string' },
            icon: { type: 'string' },
            type: { type: 'string' },
            isActive: { type: 'boolean' }
          }
        }
      }
    },
    paths: {
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Register a new user',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    email: { type: 'string' },
                    phone: { type: 'string' },
                    password: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: { 201: { description: 'User created' }, 409: { description: 'User already exists' } }
        }
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Login with email and password',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { type: 'object', properties: { email: { type: 'string' }, password: { type: 'string' } } }
              }
            }
          },
          responses: { 200: { description: 'Login successful' }, 401: { description: 'Invalid credentials' } }
        }
      },
      '/auth/refresh-token': {
        post: {
          tags: ['Auth'],
          summary: 'Refresh access token',
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { type: 'object', properties: { refreshToken: { type: 'string' } } } }
            }
          },
          responses: { 200: { description: 'Token refreshed' }, 401: { description: 'Invalid refresh token' } }
        }
      },
      '/services': {
        get: {
          tags: ['Services'],
          summary: 'Get all services',
          responses: { 200: { description: 'List of services' } }
        },
        post: {
          tags: ['Services'],
          summary: 'Create a service',
          security: [{ bearerAuth: [] }],
          responses: { 201: { description: 'Service created' } }
        }
      },
      '/services/{id}': {
        get: {
          tags: ['Services'],
          summary: 'Get service by ID',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Service found' } }
        },
        put: {
          tags: ['Services'],
          summary: 'Update a service',
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: 'Service updated' } }
        },
        delete: {
          tags: ['Services'],
          summary: 'Delete a service',
          security: [{ bearerAuth: [] }],
          responses: { 204: { description: 'Service deleted' } }
        }
      },
      '/appointments': {
        post: {
          tags: ['Appointments'],
          summary: 'Create an appointment',
          security: [{ bearerAuth: [] }],
          responses: { 201: { description: 'Appointment created' } }
        }
      },
      '/appointments/slots': {
        get: {
          tags: ['Appointments'],
          summary: 'Get available slots',
          parameters: [{ name: 'date', in: 'query', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Available slots' } }
        }
      },
      '/appointments/user': {
        get: {
          tags: ['Appointments'],
          summary: 'Get user appointments',
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: 'User appointments' } }
        }
      },
      '/appointments/{id}/cancel': {
        put: {
          tags: ['Appointments'],
          summary: 'Cancel an appointment',
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: 'Appointment cancelled' } }
        }
      },
      '/gallery': {
        get: {
          tags: ['Gallery'],
          summary: 'Get all gallery items',
          responses: { 200: { description: 'Gallery items' } }
        },
        post: {
          tags: ['Gallery'],
          summary: 'Create a gallery item',
          security: [{ bearerAuth: [] }],
          responses: { 201: { description: 'Gallery item created' } }
        }
      },
      '/gallery/{id}': {
        delete: {
          tags: ['Gallery'],
          summary: 'Delete a gallery item',
          security: [{ bearerAuth: [] }],
          responses: { 204: { description: 'Gallery item deleted' } }
        }
      },
      '/rewards': {
        get: { tags: ['Rewards'], summary: 'Get all rewards', responses: { 200: { description: 'List of rewards' } } },
        post: {
          tags: ['Rewards'],
          summary: 'Create a reward',
          security: [{ bearerAuth: [] }],
          responses: { 201: { description: 'Reward created' } }
        }
      },
      '/raffles/next': {
        get: {
          tags: ['Raffles'],
          summary: 'Obtener próximo sorteo público con cuenta regresiva',
          responses: { 200: { description: 'Próximo sorteo o fecha por defecto' } }
        }
      },
      '/raffles/current': {
        get: {
          tags: ['Raffles'],
          summary: 'Obtener sorteo activo actual',
          responses: { 200: { description: 'Sorteo activo actual' }, 404: { description: 'No hay sorteo activo' } }
        }
      },
      '/raffles/history': {
        get: {
          tags: ['Raffles'],
          summary: 'Historial de sorteos completados',
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } }
          ],
          responses: { 200: { description: 'Historial de sorteos' } }
        }
      },
      '/raffles/admin': {
        get: {
          tags: ['Raffles Admin'],
          summary: 'Listar todos los sorteos con filtros',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'completed', 'cancelled'] } },
            { name: 'isTest', in: 'query', schema: { type: 'boolean' } },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } }
          ],
          responses: { 200: { description: 'Lista de sorteos' } }
        },
        post: {
          tags: ['Raffles Admin'],
          summary: 'Crear nuevo sorteo',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['name'],
                  properties: {
                    name: { type: 'string' },
                    description: { type: 'string' },
                    durationMinutes: { type: 'integer' },
                    raffleDate: { type: 'string', format: 'date-time' },
                    isTest: { type: 'boolean' },
                    images: { type: 'array', items: { type: 'string', format: 'binary' } }
                  }
                }
              }
            }
          },
          responses: { 201: { description: 'Sorteo creado' } }
        }
      },
      '/raffles/admin/{raffleId}': {
        get: {
          tags: ['Raffles Admin'],
          summary: 'Obtener detalle de sorteo con participantes',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'raffleId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Detalle del sorteo' } }
        },
        patch: {
          tags: ['Raffles Admin'],
          summary: 'Actualizar sorteo activo',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'raffleId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Sorteo actualizado' } }
        },
        delete: {
          tags: ['Raffles Admin'],
          summary: 'Eliminar sorteo (prueba, cancelado o activo sin girar)',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'raffleId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            204: { description: 'Sorteo eliminado' },
            409: { description: 'No se puede eliminar sorteo real completado' }
          }
        }
      },
      '/raffles/admin/{raffleId}/extend': {
        patch: {
          tags: ['Raffles Admin'],
          summary: 'Extender fecha del sorteo',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'raffleId', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { type: 'object', properties: { minutes: { type: 'integer' } } } }
            }
          },
          responses: { 200: { description: 'Fecha extendida' } }
        }
      },
      '/raffles/admin/{raffleId}/cancel': {
        post: {
          tags: ['Raffles Admin'],
          summary: 'Cancelar sorteo',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'raffleId', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            content: { 'application/json': { schema: { type: 'object', properties: { reason: { type: 'string' } } } } }
          },
          responses: { 200: { description: 'Sorteo cancelado' } }
        }
      },
      '/raffles/admin/{raffleId}/participants': {
        post: {
          tags: ['Raffles Admin'],
          summary: 'Agregar participantes a un sorteo',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'raffleId', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    names: { type: 'array', items: { type: 'string' } },
                    userId: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: 'Participantes procesados' },
            409: { description: 'Lista de participantes cerrada' }
          }
        }
      },
      '/raffles/admin/{raffleId}/participants/{participantId}': {
        delete: {
          tags: ['Raffles Admin'],
          summary: 'Eliminar participante de un sorteo',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'raffleId', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'participantId', in: 'path', required: true, schema: { type: 'string' } }
          ],
          responses: { 200: { description: 'Participante eliminado' } }
        }
      },
      '/raffles/admin/{raffleId}/spin': {
        post: {
          tags: ['Raffles Admin'],
          summary: 'Girar ruleta del sorteo',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'raffleId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Ganador seleccionado' },
            400: { description: 'Sorteo aún no finalizado o sin participantes' },
            409: { description: 'Sorteo ya completado' }
          }
        }
      },
      '/loyalty': {
        get: {
          tags: ['Loyalty'],
          summary: 'Get loyalty card',
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: 'Loyalty card' } }
        }
      },
      '/loyalty/claim': {
        post: {
          tags: ['Loyalty'],
          summary: 'Claim reward',
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: 'Reward claimed' } }
        }
      },
      '/loyalty/spin': {
        post: {
          tags: ['Loyalty'],
          summary: 'Spin for random reward',
          responses: { 200: { description: 'Random reward' } }
        }
      }
    }
  },
  apis: []
};

export default swaggerJsdoc(options);
