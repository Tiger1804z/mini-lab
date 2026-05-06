"use server";

// redirect : fonction Next,js pour rediriger le user vers une autre page 
import { redirect } from "next/navigation";
// stripe : notre singleton Stripe pour interagir avec l'API Stripe
import { stripe } from "../lib/stripe";
import prisma from "../lib/prisma";
import { z } from "zod";


const createCheckoutSessionSchema = z.object({
    cartId: z.string().min(1,'Cart ID est obligatoire'),
});

// inferer automatiquement le type Typescript a partir du schema zod
type CreateCheckoutSessionInput = z.infer<typeof createCheckoutSessionSchema>;


// Fonction asynchrone exportée c le server action appele depuis le client
// elle retourne void car elle termine par une redirection

export async function createCheckoutSession(input: CreateCheckoutSessionInput): Promise<void> {
    // Valider les données d'entrée avec zod
    const parsed = createCheckoutSessionSchema.safeParse(input);
    if (!parsed.success) {
        // Si la validation échoue, on lance une erreur avec le premier message d'erreur de zod
        throw new Error(parsed.error.issues[0].message);
    }
    // destructurer les données validées pour extraire le cartId
    const { cartId } = parsed.data;


    // identifiant utilisateur fictif
    const userId = 'demo-user-id';

    // Récupérer le panier depuis la base de données en utilisant Prisma
    // findUnique : méthode Prisma pour trouver un enregistrement unique basé sur une condition
    const cart = await prisma.cart.findUnique({
        where: { id: cartId },
        include: {
            items: {
                include: {
                    product: true, // inclure les détails du produit pour chaque item
                },
            },
        },
    });

    if (!cart) {
        throw new Error("Panier non trouvé");
    }

    if (cart.items.length === 0) {
        throw new Error("Le panier est vide");
    }

    if (cart.userId !== userId) {
        throw new Error("Ce panier ne correspond pas a l'utilisateur demo");
    }

    // transformer les articles du panier en format attendu par Stripe
    const lineItems = cart.items.map((item) => {
        const priceInCents = Math.round(Number(item.product.price) * 100);

        if (priceInCents <= 0) {
            throw new Error(`Prix invalide pour le produit : ${item.product.name}`);
        }

        return {
            price_data: {
                currency: "cad",
                product_data: {
                    name: item.product.name,
                    description: item.product.description ?? undefined,
                },
                unit_amount: priceInCents,
            },
            quantity: item.quantity,
        };
    });

    const baseUrl =
        process.env.NEXT_PUBLIC_APP_URL ??
        process.env.APP_URL ??
        "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: lineItems,
        success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/checkout/cancel`,
        metadata: {
            cartId: cart.id,
            userId,
        },
    });

    if (!session.url) {
        throw new Error("Stripe n'a pas retourne d'URL de paiement");
    }

    redirect(session.url);
}
