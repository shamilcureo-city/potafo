import { Link, Navigate } from "react-router-dom";
import { useAuthStore } from "../../store/auth";

const features = [
  {
    title: "AI Phone Ordering",
    description:
      "AI answers calls in Malayalam, takes orders conversationally, and confirms before placing. No robotic IVR menus.",
    icon: "\uD83D\uDCDE",
  },
  {
    title: "WhatsApp Alerts",
    description:
      "Instant order notifications to your WhatsApp with Accept/Reject buttons. Never miss an order again.",
    icon: "\uD83D\uDCF2",
  },
  {
    title: "Live Dashboard",
    description:
      "Real-time order management, call logs, menu control, and analytics all in one place.",
    icon: "\uD83D\uDCCA",
  },
  {
    title: "AI Menu Setup",
    description:
      "Upload a photo of your menu. AI extracts items, prices, and categories automatically.",
    icon: "\uD83C\uDF7D\uFE0F",
  },
];

const steps = [
  {
    step: "1",
    title: "Sign Up",
    description: "Create your account and add your restaurant details in under 2 minutes.",
  },
  {
    step: "2",
    title: "Upload Menu",
    description: "Upload a photo or PDF of your menu. Our AI structures it automatically.",
  },
  {
    step: "3",
    title: "Go Live",
    description: "Get a virtual phone number. Customers call, AI takes orders, you fulfill.",
  },
];

const plans = [
  {
    name: "Starter",
    price: "2,999",
    calls: "300",
    overage: "12",
    popular: false,
  },
  {
    name: "Growth",
    price: "4,999",
    calls: "750",
    overage: "10",
    popular: true,
  },
  {
    name: "Pro",
    price: "7,999",
    calls: "1,500",
    overage: "8",
    popular: false,
  },
];

export default function HomePage() {
  const { token, user } = useAuthStore();

  // Redirect to dashboard if already logged in
  if (token && user) {
    return <Navigate to="/orders" replace />;
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="border-b bg-white sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <span className="text-2xl font-bold text-primary-600">Potafo</span>
          <div className="flex items-center gap-4">
            <Link
              to="/login"
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Log In
            </Link>
            <Link
              to="/signup"
              className="bg-primary-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-20 pb-24 text-center">
        <h1 className="text-5xl font-bold text-gray-900 leading-tight max-w-3xl mx-auto">
          Never Miss an Order.{" "}
          <span className="text-primary-600">Malayalam-First AI</span> for
          Kerala Restaurants.
        </h1>
        <p className="text-xl text-gray-500 mt-6 max-w-2xl mx-auto">
          AI answers your restaurant's phone calls in Malayalam, takes food
          orders conversationally, and sends them to your dashboard and WhatsApp
          instantly.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <Link
            to="/signup"
            className="bg-primary-600 text-white px-8 py-3 rounded-lg text-lg font-medium hover:bg-primary-700 transition-colors"
          >
            Get Started Free
          </Link>
          <Link
            to="/login"
            className="border border-gray-300 text-gray-700 px-8 py-3 rounded-lg text-lg font-medium hover:bg-gray-50 transition-colors"
          >
            Log In
          </Link>
        </div>
        <p className="text-sm text-gray-400 mt-4">
          First month free for early restaurants. No credit card required.
        </p>
      </section>

      {/* Features */}
      <section className="bg-gray-50 py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-4">
            Everything You Need to Automate Phone Orders
          </h2>
          <p className="text-gray-500 text-center mb-12 max-w-xl mx-auto">
            Built specifically for Kerala restaurants. Malayalam-native from day one.
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f) => (
              <div
                key={f.title}
                className="bg-white rounded-xl border p-6 hover:shadow-md transition-shadow"
              >
                <div className="text-4xl mb-4">{f.icon}</div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {f.title}
                </h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  {f.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">
            Go Live in 3 Simple Steps
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((s) => (
              <div key={s.step} className="text-center">
                <div className="w-12 h-12 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  {s.step}
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {s.title}
                </h3>
                <p className="text-sm text-gray-500">{s.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="bg-gray-50 py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-4">
            Simple, Transparent Pricing
          </h2>
          <p className="text-gray-500 text-center mb-12">
            Per outlet, per month. No hidden fees.
          </p>
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`bg-white rounded-xl border-2 p-8 text-center ${
                  plan.popular
                    ? "border-primary-500 shadow-lg relative"
                    : "border-gray-200"
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary-600 text-white text-xs font-medium px-3 py-1 rounded-full">
                    Most Popular
                  </span>
                )}
                <h3 className="text-xl font-bold text-gray-900">
                  {plan.name}
                </h3>
                <div className="mt-4">
                  <span className="text-4xl font-bold text-gray-900">
                    {"\u20B9"}{plan.price}
                  </span>
                  <span className="text-gray-500">/mo</span>
                </div>
                <div className="mt-4 space-y-2 text-sm text-gray-500">
                  <p>Up to {plan.calls} AI calls/month</p>
                  <p>{"\u20B9"}{plan.overage}/call overage</p>
                  <p>WhatsApp alerts included</p>
                  <p>Live dashboard access</p>
                </div>
                <Link
                  to="/signup"
                  className={`mt-6 block w-full py-2 rounded-lg font-medium text-sm transition-colors ${
                    plan.popular
                      ? "bg-primary-600 text-white hover:bg-primary-700"
                      : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  Get Started
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Ready to Stop Missing Orders?
          </h2>
          <p className="text-gray-500 mb-8 max-w-lg mx-auto">
            Join Kerala's first AI-powered phone ordering platform.
            First month free for early restaurants.
          </p>
          <Link
            to="/signup"
            className="bg-primary-600 text-white px-8 py-3 rounded-lg text-lg font-medium hover:bg-primary-700 transition-colors"
          >
            Sign Up Now
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-sm text-gray-400">
          <span className="font-semibold text-gray-600">Potafo</span>
          <span>Malayalam-first AI for Kerala restaurants</span>
        </div>
      </footer>
    </div>
  );
}
