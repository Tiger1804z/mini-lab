import Link from "next/link";

export default function SuccessPage() {
  return (
    <main className="mx-auto max-w-2xl p-8 text-center">
      <h1 className="mb-4 text-3xl font-bold text-green-600">
        Paiement reussi
      </h1>

      <p className="mb-6 text-gray-600">
        Merci pour votre commande. La session Stripe a ete completee.
      </p>

      <Link
        href="/cart"
        className="inline-block rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700"
      >
        Retour au panier
      </Link>
    </main>
  );
}
