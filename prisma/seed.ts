import "dotenv/config";

import { PrismaNeon } from "@prisma/adapter-neon";
import { Prisma, PrismaClient } from "../app/generated/prisma/client";

const DEMO_USER_ID = "demo-user-id";
const DEMO_CART_ID = "seed-cart-demo-user";

const products = [
  {
    id: "seed-product-coffee-beans",
    name: "Cafe en grains espresso",
    description: "Cafe arabica torrifie, notes de chocolat noir et noisette.",
    price: "18.99",
    quantity: 2,
  },
  {
    id: "seed-product-ceramic-mug",
    name: "Tasse ceramique 350 ml",
    description: "Tasse robuste avec finition mate, ideale pour le cafe du matin.",
    price: "14.50",
    quantity: 1,
  },
  {
    id: "seed-product-desk-lamp",
    name: "Lampe de bureau LED",
    description: "Lampe reglable avec trois niveaux d'intensite.",
    price: "42.00",
    quantity: 1,
  },
  {
    id: "seed-product-notebook",
    name: "Carnet de notes A5",
    description: "Carnet quadrille de 160 pages avec couverture rigide.",
    price: "9.75",
    quantity: 3,
  },
  {
    id: "seed-product-wireless-mouse",
    name: "Souris sans fil compacte",
    description: "Souris ergonomique avec connexion USB et longue autonomie.",
    price: "27.49",
    quantity: 1,
  },
] as const;

const demoCartProducts = products.slice(0, 4);
const demoCartItemIds = demoCartProducts.map((product) => `seed-cart-item-${product.id}`);

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not set.");
  }

  const adapter = new PrismaNeon({ connectionString });

  return new PrismaClient({
    adapter,
    log: ["error", "warn"],
  });
}

async function main() {
  const prisma = createPrismaClient();

  console.log("Starting Prisma seed...");
  console.log(`Demo user: ${DEMO_USER_ID}`);

  try {
    console.log(`Upserting ${products.length} products...`);

    for (const product of products) {
      await prisma.product.upsert({
        where: { id: product.id },
        update: {
          name: product.name,
          description: product.description,
          price: new Prisma.Decimal(product.price),
        },
        create: {
          id: product.id,
          name: product.name,
          description: product.description,
          price: new Prisma.Decimal(product.price),
        },
      });

      console.log(`Product ready: ${product.name} (${product.price} CAD)`);
    }

    console.log("Upserting demo cart...");

    const cart = await prisma.cart.upsert({
      where: { id: DEMO_CART_ID },
      update: {
        userId: DEMO_USER_ID,
      },
      create: {
        id: DEMO_CART_ID,
        userId: DEMO_USER_ID,
      },
    });

    console.log(`Demo cart ready: ${cart.id}`);
    console.log("Cleaning stale demo cart data...");

    await prisma.cartItem.deleteMany({
      where: {
        cart: {
          userId: DEMO_USER_ID,
        },
        OR: [
          {
            cartId: {
              not: DEMO_CART_ID,
            },
          },
          {
            id: {
              notIn: demoCartItemIds,
            },
          },
        ],
      },
    });

    await prisma.cart.deleteMany({
      where: {
        userId: DEMO_USER_ID,
        id: {
          not: DEMO_CART_ID,
        },
      },
    });

    console.log("Upserting demo cart items...");

    for (const product of demoCartProducts) {
      const cartItemId = `seed-cart-item-${product.id}`;

      await prisma.cartItem.upsert({
        where: { id: cartItemId },
        update: {
          quantity: product.quantity,
          cart: {
            connect: { id: cart.id },
          },
          product: {
            connect: { id: product.id },
          },
        },
        create: {
          id: cartItemId,
          quantity: product.quantity,
          cart: {
            connect: { id: cart.id },
          },
          product: {
            connect: { id: product.id },
          },
        },
      });

      console.log(`Cart item ready: ${product.name} x ${product.quantity}`);
    }

    const seededCart = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    const total =
      seededCart?.items.reduce((sum, item) => {
        return sum + Number(item.product.price) * item.quantity;
      }, 0) ?? 0;

    console.log("Seed completed.");
    console.log(`Products in database: ${products.length}`);
    console.log(`Items in demo cart: ${seededCart?.items.length ?? 0}`);
    console.log(`Demo cart total: ${total.toFixed(2)} CAD`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Seed failed.");
  console.error(error);
  process.exit(1);
});
