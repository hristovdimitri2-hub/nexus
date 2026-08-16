import { NextResponse } from 'next/server'

/**
 * GET /openapi.json
 * OpenAPI 3.1 спецификация за всички NEXUS API endpoints.
 */
export async function GET() {
  const spec = {
    openapi: '3.1.0',
    info: {
      title: 'NEXUS Discovery Engine API',
      description:
        'AI Research Operating System — Kristo Intelligence. x402 Protocol за USDC плащания.',
      version: '1.0.0',
      contact: {
        name: 'Kristo Intelligence',
        url: 'https://nexus.kristo-intelligence.com',
      },
    },
    servers: [
      { url: 'https://nexus.kristo-intelligence.com', description: 'Production' },
      { url: 'http://localhost:3000', description: 'Development' },
    ],
    tags: [
      { name: 'Products', description: 'Публичен каталог на услуги' },
      { name: 'x402', description: 'x402 Protocol плащания' },
      { name: 'NEXUS', description: 'NEXUS Discovery Engine' },
      { name: 'Broadcast', description: 'Discord/Telegram нотификации' },
    ],
    paths: {
      '/api/products': {
        get: {
          tags: ['Products'],
          summary: 'Публичен каталог на всички услуги',
          responses: {
            '200': {
              description: 'Списък от услуги',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        name: { type: 'string' },
                        slug: { type: 'string' },
                        description: { type: 'string' },
                        category: { type: 'string' },
                        priceUsdc: { type: 'number' },
                        features: { type: 'array', items: { type: 'string' } },
                        popular: { type: 'boolean' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/x402/pay': {
        post: {
          tags: ['x402'],
          summary: 'Генерира x402 плащане',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['serviceId', 'amount'],
                  properties: {
                    serviceId: { type: 'string' },
                    amount: { type: 'number' },
                    currency: { type: 'string', default: 'USDC' },
                  },
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'Payment URL генериран',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      paymentUrl: { type: 'string' },
                      serviceId: { type: 'string' },
                      amount: { type: 'number' },
                      currency: { type: 'string' },
                      status: { type: 'string' },
                      expiresAt: { type: 'string', format: 'date-time' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/broadcast': {
        post: {
          tags: ['Broadcast'],
          summary: 'Изпраща нотификация в Discord и Telegram',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['title', 'description'],
                  properties: {
                    title: { type: 'string' },
                    description: { type: 'string' },
                    type: { type: 'string', default: 'scientific' },
                    priceUsdc: { type: 'number', default: 49 },
                    slug: { type: 'string', default: 'nexus-discoveries' },
                  },
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'Нотификацията е изпратена',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      discord: { type: 'boolean' },
                      telegram: { type: 'boolean' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/nexus/sync': {
        get: {
          tags: ['NEXUS'],
          summary: 'Статус на NEXUS Bridge',
          responses: {
            '200': {
              description: 'Bridge статус',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      bridge: { type: 'string' },
                      interval: { type: 'string' },
                      lastSync: { type: 'string', nullable: true },
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
        post: {
          tags: ['NEXUS'],
          summary: 'Ръчен NEXUS sync',
          responses: {
            '200': {
              description: 'Резултат от синхронизацията',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      synced: { type: 'number' },
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/nexus/discoveries': {
        get: {
          tags: ['NEXUS'],
          summary: 'Списък открития',
          parameters: [
            {
              name: 'type',
              in: 'query',
              schema: { type: 'string' },
              description: 'Филтър по тип (scientific, engineering, business, hypothesis)',
            },
            {
              name: 'status',
              in: 'query',
              schema: { type: 'string' },
              description: 'Филтър по статус (new, analyzing, validated, archived)',
            },
          ],
          responses: {
            '200': {
              description: 'Списък от открития',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        title: { type: 'string' },
                        description: { type: 'string' },
                        type: { type: 'string' },
                        status: { type: 'string' },
                        priority: { type: 'number' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        post: {
          tags: ['NEXUS'],
          summary: 'Създаване на ново откритие',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['title', 'description', 'type'],
                  properties: {
                    title: { type: 'string' },
                    description: { type: 'string' },
                    type: { type: 'string' },
                    priority: { type: 'number' },
                  },
                },
              },
            },
          },
          responses: {
            '201': { description: 'Откритието е създадено' },
            '400': { description: 'Липсващи задължителни полета' },
          },
        },
      },
    },
  }

  return NextResponse.json(spec, {
    headers: {
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}