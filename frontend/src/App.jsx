import { Phone, ShieldCheck } from "lucide-react";

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-xl w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium mb-4">
          <ShieldCheck className="w-4 h-4" />
          Phase 0 Ready — Ready for Branch Split
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          JanSahayak AI
        </h1>
        <p className="mt-2 text-slate-600">
          Your Voice. Your City. Your Solution.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3 text-sm text-slate-500">
          <Phone className="w-4 h-4 text-blue-600" />
          <span>Person 2 builds Citizen Voice Portal &amp; Admin Dashboard here.</span>
        </div>
      </div>
    </div>
  );
}
