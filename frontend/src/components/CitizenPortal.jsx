import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  Loader2,
  MessageSquareText,
  Mic,
  Phone,
  PhoneCall,
  Search,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import {
  getPublicConfig,
  requestAgentCall,
  submitComplaintFeedback,
  trackComplaint,
} from "../api/client";
import {
  LANGUAGE_META,
  SEVERITY_STYLES,
  STATUS_STYLES,
  formatRelativeTime,
  formatTimestamp,
} from "../utils/formatters";
import ComplaintFormModal from "./ComplaintFormModal";
import TiltCard from "./TiltCard";

const LOCALIZED_COPY = {
  en: {
    onlineBadge: "Multilingual Voice AI Online · Powered by Bolna.ai",
    heading: "How can we help your city today?",
    subtitle:
      "Report civic issues your way — speak in your browser, call from mobile, or submit a quick form. AI registers, routes, and verifies every complaint.",
    chooseLang: "Choose your language",
    callNowBtn: "Call JanSahayak Now",
    talkHint: "Tap to start a live browser voice call via Bolna.ai",
    mobileCallTitle: "Call via Mobile",
    mobileCallDesc: "Speak directly with our AI helpline from any phone.",
    comingSoon: "Coming soon",
    formTitle: "Register via Form",
    formDesc: "Prefer typing? Submit details and get your Complaint ID immediately.",
    openFormBtn: "Open Complaint Form",
    simulateCallBtn: "Simulate Voice Call",
    trackerTitle: "Track Status & Leave Feedback",
    trackerSubtitle: "Enter your Complaint ID (e.g., JSA-2026-001) or registered phone number.",
    trackBtn: "Track Status",
    tryLookup: "Try quick lookup:",
    recentTitle: "Recent Civic Reports",
    openDetails: "Open full details →",
  },
  hi: {
    onlineBadge: "बहुभाषी वॉयस AI ऑनलाइन · Bolna.ai द्वारा संचालित",
    heading: "आज हम आपके शहर की कैसे मदद कर सकते हैं?",
    subtitle:
      "अपनी सुविधा अनुसार शिकायत दर्ज करें — ब्राउज़र से बोलें, मोबाइल से कॉल करें, या फॉर्म भरें। AI हर शिकायत दर्ज कर, सही विभाग को भेजकर, समाधान की पुष्टि करता है।",
    chooseLang: "अपनी भाषा चुनें",
    callNowBtn: "जनसहायक को अभी कॉल करें",
    talkHint: "Bolna.ai के माध्यम से वॉयस कॉल शुरू करने के लिए टैप करें",
    mobileCallTitle: "मोबाइल से कॉल करें",
    mobileCallDesc: "किसी भी फोन से हमारी AI हेल्पलाइन पर बात करें।",
    comingSoon: "जल्द आ रहा है",
    formTitle: "फॉर्म से दर्ज करें",
    formDesc: "लिखना पसंद है? विवरण भरें और तुरंत शिकायत ID प्राप्त करें।",
    openFormBtn: "शिकायत फॉर्म खोलें",
    simulateCallBtn: "वॉयस कॉल सिमुलेट करें",
    trackerTitle: "स्थिति ट्रैक करें और फीडबैक दें",
    trackerSubtitle: "अपनी शिकायत ID (जैसे JSA-2026-001) या पंजीकृत फोन नंबर दर्ज करें।",
    trackBtn: "स्थिति जांचें",
    tryLookup: "त्वरित खोज आज़माएं:",
    recentTitle: "हाल की नागरिक शिकायतें",
    openDetails: "पूरा विवरण खोलें →",
  },
  te: {
    onlineBadge: "బహుభాషా వాయిస్ AI ఆన్‌లైన్ · Bolna.ai ద్వారా",
    heading: "ఈరోజు మీ నగరానికి మేము ఎలా సహాయం చేయగలము?",
    subtitle:
      "మీకు అనుకూలంగా ఫిర్యాదు చేయండి — బ్రౌజర్‌లో మాట్లాడండి, మొబైల్ నుండి కాల్ చేయండి లేదా ఫారమ్ సమర్పించండి.",
    chooseLang: "మీ భాషను ఎంచుకోండి",
    callNowBtn: "జనసహాయక్‌కు కాల్ చేయండి",
    talkHint: "Bolna.ai వాయిస్ కాల్ ప్రారంభించడానికి ట్యాప్ చేయండి",
    mobileCallTitle: "మొబైల్ ద్వారా కాల్",
    mobileCallDesc: "ఏదైనా ఫోన్ నుండి నేరుగా AI హెల్ప్‌లైన్‌తో మాట్లాడండి.",
    comingSoon: "త్వరలో వస్తుంది",
    formTitle: "ఫారమ్ ద్వారా నమోదు",
    formDesc: "టైప్ చేయాలనుకుంటున్నారా? వెంటనే ఫిర్యాదు ID పొందండి.",
    openFormBtn: "ఫిర్యాదు ఫారమ్ తెరవండి",
    simulateCallBtn: "వాయిస్ కాల్ సిమ్యులేట్ చేయండి",
    trackerTitle: "స్థితిని ట్రాక్ చేయండి & ఫీడ్‌బ్యాక్",
    trackerSubtitle: "మీ ఫిర్యాదు ID (ఉదా. JSA-2026-001) లేదా ఫోన్ నంబర్ నమోదు చేయండి.",
    trackBtn: "స్థితిని చూడండి",
    tryLookup: "త్వరిత శోధన:",
    recentTitle: "ఇటీవలి పౌర ఫిర్యాదులు",
    openDetails: "పూర్తి వివరాలు చూడండి →",
  },
  ta: {
    onlineBadge: "பன்மொழி குரல் AI ஆன்லைன் · Bolna.ai மூலம்",
    heading: "இன்று உங்கள் நகரத்திற்கு நாங்கள் எவ்வாறு உதவ முடியும்?",
    subtitle:
      "உங்கள் வழியில் புகார் அளிக்கவும் — உலாவியில் பேசுங்கள், மொபைலில் அழைக்கவும் அல்லது படிவம் சமர்ப்பிக்கவும்.",
    chooseLang: "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்",
    callNowBtn: "ஜனசஹாயக்கை அழைக்கவும்",
    talkHint: "Bolna.ai குரல் அழைப்பைத் தொடங்க தட்டவும்",
    mobileCallTitle: "மொபைல் மூலம் அழைப்பு",
    mobileCallDesc: "எந்த தொலைபேசியிலிருந்தும் AI உதவி மையத்துடன் பேசுங்கள்.",
    comingSoon: "விரைவில் வருகிறது",
    formTitle: "படிவம் மூலம் பதிவு",
    formDesc: "விவரங்களை உள்ளிட்டு உடனடியாக புகார் ID பெறுங்கள்.",
    openFormBtn: "புகார் படிவத்தைத் திற",
    simulateCallBtn: "குரல் அழைப்பை உருவகப்படுத்து",
    trackerTitle: "நிலையைக் கண்காணிக்கவும் & கருத்து",
    trackerSubtitle: "உங்கள் புகார் ID (எ.கா. JSA-2026-001) அல்லது தொலைபேசி எண்ணை உள்ளிடவும்.",
    trackBtn: "நிலையைப் பார்",
    tryLookup: "விரைவு தேடல்:",
    recentTitle: "சமீபத்திய நகரப் புகார்கள்",
    openDetails: "முழு விவரங்களைத் திறக்க →",
  },
  kn: {
    onlineBadge: "ಬಹುಭಾಷಾ ವಾಯ್ಸ್ AI ಆನ್‌ಲೈನ್ · Bolna.ai ನಿಂದ",
    heading: "ಇಂದು ನಿಮ್ಮ ನಗರಕ್ಕೆ ನಾವು ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು?",
    subtitle:
      "ನಿಮ್ಮ ಅನುಕೂಲಕ್ಕೆ ತಕ್ಕಂತೆ ದೂರು ನೀಡಿ — ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ, ಮೊಬೈಲ್‌ನಿಂದ ಕರೆ ಮಾಡಿ ಅಥವಾ ಫಾರ್ಮ್ ಸಲ್ಲಿಸಿ.",
    chooseLang: "ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
    callNowBtn: "ಜನಸಹಾಯಕ್‌ಗೆ ಕರೆ ಮಾಡಿ",
    talkHint: "Bolna.ai ವಾಯ್ಸ್ ಕರೆ ಪ್ರಾರಂಭಿಸಲು ಟ್ಯಾಪ್ ಮಾಡಿ",
    mobileCallTitle: "ಮೊಬೈಲ್ ಮೂಲಕ ಕರೆ",
    mobileCallDesc: "ಯಾವುದೇ ಫೋನ್‌ನಿಂದ ನಮ್ಮ AI ಹೆಲ್ಪ್‌ಲೈನ್‌ನೊಂದಿಗೆ ಮಾತನಾಡಿ.",
    comingSoon: "ಶೀಘ್ರದಲ್ಲೇ ಬರಲಿದೆ",
    formTitle: "ಫಾರ್ಮ್ ಮೂಲಕ ನೋಂದಣಿ",
    formDesc: "ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ ತಕ್ಷಣವೇ ದೂರು ID ಪಡೆಯಿರಿ.",
    openFormBtn: "ದೂರು ಫಾರ್ಮ್ ತೆರೆಯಿರಿ",
    simulateCallBtn: "ವಾಯ್ಸ್ ಕರೆ ಸಿಮ್ಯುಲೇಟ್ ಮಾಡಿ",
    trackerTitle: "ಸ್ಥಿತಿ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ & ಪ್ರತಿಕ್ರಿಯೆ",
    trackerSubtitle: "ನಿಮ್ಮ ದೂರು ID (ಉದಾ. JSA-2026-001) ಅಥವಾ ಫೋನ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.",
    trackBtn: "ಸ್ಥಿತಿ ನೋಡಿ",
    tryLookup: "ತ್ವರಿತ ಹುಡುಕಾಟ:",
    recentTitle: "ಇತ್ತೀಚಿನ ನಾಗರಿಕ ವರದಿಗಳು",
    openDetails: "ಪೂರ್ಣ ವಿವರಗಳನ್ನು ತೆರೆಯಿರಿ →",
  },
};

function StarRating({ value, onChange, readOnly = false }) {
  return (
    <div className="inline-flex items-center gap-1.5 bg-white/[0.04] px-3 py-1.5 rounded-full border border-white/10">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={readOnly}
          onClick={() => onChange?.(n)}
          className={`transition ${readOnly ? "cursor-default" : "cursor-pointer hover:scale-125"}`}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
        >
          <Star
            className={`w-4 h-4 ${
              n <= (value || 0)
                ? "fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]"
                : "text-slate-600"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

export default function CitizenPortal({
  complaints,
  onOpenSimulate,
  onSelectComplaint,
  onMutated,
  onNotify,
}) {
  const [language, setLanguage] = useState("en");
  const [publicConfig, setPublicConfig] = useState({
    bolna_inbound_phone: null,
    web_call_enabled: false,
    outbound_call_enabled: false,
  });
  const [calling, setCalling] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [callerName, setCallerName] = useState("");
  const [callBanner, setCallBanner] = useState(null);
  const [formOpen, setFormOpen] = useState(false);

  const [query, setQuery] = useState("");
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackedResult, setTrackedResult] = useState(null);
  const [trackedError, setTrackedError] = useState("");

  // Citizen feedback state
  const [isFixed, setIsFixed] = useState(true);
  const [rating, setRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const copy = LOCALIZED_COPY[language] || LOCALIZED_COPY.en;

  useEffect(() => {
    let mounted = true;
    getPublicConfig()
      .then((cfg) => {
        if (mounted && cfg) setPublicConfig(cfg);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  async function handleStartVoiceCall(e) {
    e?.preventDefault();
    const cleaned = phoneInput.trim();
    if (!cleaned) {
      setCallBanner({
        type: "error",
        text: "Please enter your 10-digit mobile number (e.g., 9876543210) so JanSahayak AI can call you right away.",
      });
      return;
    }
    setCalling(true);
    setCallBanner(null);
    try {
      const res = await requestAgentCall({
        phone: cleaned,
        citizen_name: callerName.trim() || "Anonymous Citizen",
        language,
      });
      setCallBanner({
        type: "success",
        text: res?.message || `Calling ${cleaned} now! Please answer your phone.`,
      });
      onNotify?.(`Calling ${res?.target_phone || cleaned} via JanSahayak AI!`, "success");
    } catch (err) {
      setCallBanner({
        type: "error",
        text: `Unable to place call: ${err.message}`,
      });
      onNotify?.("Could not initiate phone call", "error");
    } finally {
      setCalling(false);
    }
  }

  async function handleTrack(e, overrideQuery) {
    e?.preventDefault();
    const q = (overrideQuery ?? query).trim();
    if (!q) return;
    setTrackingLoading(true);
    setTrackedError("");
    try {
      const result = await trackComplaint(q);
      setTrackedResult(result);
      setIsFixed(true);
      setRating(result?.rating || 5);
      setFeedbackText("");
    } catch (err) {
      setTrackedResult(null);
      setTrackedError(err.message);
    } finally {
      setTrackingLoading(false);
    }
  }

  async function handleSubmitFeedback(e) {
    e.preventDefault();
    if (!trackedResult) return;
    setSubmittingFeedback(true);
    try {
      await submitComplaintFeedback(trackedResult.id, {
        is_fixed: isFixed,
        rating,
        feedback: feedbackText.trim() || undefined,
      });
      const refreshed = await trackComplaint(trackedResult.id);
      setTrackedResult(refreshed);
      setFeedbackText("");
      await onMutated?.();
      onNotify?.(
        isFixed
          ? `${trackedResult.id} confirmed & marked Verified (${rating}/5)`
          : `${trackedResult.id} reopened & escalated!`,
        isFixed ? "success" : "warning"
      );
    } catch (err) {
      onNotify?.(`Feedback failed: ${err.message}`, "error");
    } finally {
      setSubmittingFeedback(false);
    }
  }

  const recentComplaints = complaints.slice(0, 3);
  const showFeedbackCard =
    trackedResult && trackedResult.status !== "Verified";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-10 space-y-8">
      {/* Hero Architectural Command Stage */}
      <section className="hud-tile spotlight-card relative overflow-hidden rounded-[2rem] p-6 sm:p-10 lg:p-12">
        <div
          className="absolute -top-32 -right-24 w-96 h-96 rounded-full blur-[110px] opacity-30 pointer-events-none"
          style={{ background: "hsla(var(--cursor-hue, 168), 90%, 55%, 0.65)" }}
        />
        <div
          className="absolute -bottom-32 -left-24 w-96 h-96 rounded-full blur-[110px] opacity-25 pointer-events-none"
          style={{ background: "hsla(var(--cursor-hue-alt, 215), 90%, 58%, 0.6)" }}
        />

        <div className="relative z-[2] grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-400/10 border border-emerald-400/30 text-xs font-semibold tracking-wide text-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.2)]">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              {copy.onlineBadge}
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-[-0.03em] leading-[1.06] bg-gradient-to-br from-white via-slate-100 to-cyan-200 bg-clip-text text-transparent">
              {copy.heading}
            </h1>

            <p className="text-slate-300 text-base sm:text-lg max-w-xl leading-relaxed">
              {copy.subtitle}
            </p>

            {/* Decorative Lifecycle Flow Strip */}
            <div className="grid grid-cols-3 gap-2.5 max-w-xl pt-1">
              {[
                { step: "01", title: "Voice / Web", sub: "5 Languages" },
                { step: "02", title: "AI Route", sub: "Dedup + SLA" },
                { step: "03", title: "Call Verify", sub: "Citizen Rating" },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl bg-white/[0.035] border border-white/10 px-3.5 py-2.5 backdrop-blur-md"
                >
                  <div className="font-mono text-[10px] font-bold text-cyan-300">
                    STEP {item.step}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-white mt-0.5">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-400">{item.sub}</div>
                </div>
              ))}
            </div>

            {/* Language Selector */}
            <div className="pt-1">
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400 mb-3">
                {copy.chooseLang}
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(LANGUAGE_META).map(([code, meta]) => (
                  <button
                    key={code}
                    onClick={() => setLanguage(code)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all border cursor-pointer ${
                      language === code
                        ? "bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 border-transparent shadow-[0_0_24px_rgba(52,211,153,0.45)] scale-[1.03]"
                        : "bg-white/[0.04] text-slate-200 border-white/15 hover:bg-white/10 hover:border-white/30"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        language === code ? "bg-slate-950" : "bg-cyan-400/60"
                      }`}
                    />
                    {meta.native}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Primary Way #1: Floating Voice HUD Dialer */}
          <div className="lg:col-span-5">
            <TiltCard intensity={5} className="rounded-[1.75rem]">
              <form
                onSubmit={handleStartVoiceCall}
                className="bg-[#060a18]/85 backdrop-blur-2xl border border-white/15 rounded-[1.75rem] overflow-hidden shadow-2xl"
              >
                {/* Mini HUD Top Strip */}
                <div className="px-5 py-3 border-b border-white/10 bg-white/[0.03] flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-400/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-400/70" />
                  </div>
                  <span className="font-mono text-emerald-300 font-semibold">
                    {publicConfig.web_call_enabled
                      ? "● BOLNA VOICE READY"
                      : "● CONNECTING..."}
                  </span>
                </div>

                <div className="p-6 text-center space-y-4">
                  <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
                    <span className="absolute inset-0 rounded-full border border-emerald-400/45 animate-voice-ring" />
                    <span
                      className="absolute inset-0 rounded-full border border-cyan-400/35 animate-voice-ring"
                      style={{ animationDelay: "1.1s" }}
                    />
                    <div
                      className="relative w-20 h-20 rounded-full flex items-center justify-center shadow-xl"
                      style={{
                        background:
                          "linear-gradient(135deg, hsla(var(--cursor-hue, 168), 90%, 48%, 1), hsla(var(--cursor-hue-alt, 215), 90%, 56%, 1))",
                        boxShadow: "0 14px 36px -6px hsla(var(--cursor-hue, 168), 90%, 55%, 0.65)",
                      }}
                    >
                      {calling ? (
                        <Loader2 className="w-9 h-9 text-white animate-spin" />
                      ) : (
                        <PhoneCall className="w-9 h-9 text-white" />
                      )}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-display text-xl font-bold text-white">
                      {copy.callNowBtn}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1">
                      Enter your mobile number — our AI will call you in seconds.
                    </p>
                  </div>

                  <div className="space-y-2.5 text-left">
                    <input
                      type="text"
                      value={callerName}
                      onChange={(e) => setCallerName(e.target.value)}
                      placeholder="Your name (optional)"
                      className="w-full px-4 py-2.5 rounded-full bg-white/[0.04] border border-white/15 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/70 focus:border-emerald-400/50 transition"
                    />
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="+91 98765 43210"
                      required
                      className="w-full px-4 py-2.5 rounded-full bg-white/10 border border-white/20 text-white placeholder-slate-400 text-sm font-mono font-medium focus:outline-none focus:ring-2 focus:ring-emerald-400/70 focus:border-emerald-400/50 transition"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={calling}
                    className="btn-luminous w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 text-slate-950 font-bold text-sm transition-all cursor-pointer disabled:opacity-70"
                  >
                    {calling ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Phone className="w-4 h-4" />
                    )}
                    {calling ? "Dialing your phone..." : "Call Me Now"}
                  </button>

                  {/* Small backup demo button */}
                  <button
                    type="button"
                    onClick={() => onOpenSimulate(language)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-white/[0.04] hover:bg-white/10 text-slate-300 border border-white/10 font-medium text-xs transition cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5 text-cyan-300" />
                    {copy.simulateCallBtn} (Demo Backup)
                  </button>

                  {callBanner && (
                    <div
                      className={`text-left text-xs rounded-2xl p-3 border ${
                        callBanner.type === "error"
                          ? "bg-rose-500/20 border-rose-400/40 text-rose-100"
                          : callBanner.type === "success"
                          ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-100"
                          : "bg-sky-500/20 border-sky-400/40 text-sky-100"
                      }`}
                    >
                      {callBanner.text}
                    </div>
                  )}
                </div>
              </form>
            </TiltCard>
          </div>
        </div>
      </section>

      {/* Ways #2 & #3: Horizontal Split Bento Intake Tiles */}
      <section className="grid md:grid-cols-2 gap-5">
        <TiltCard className="hud-tile rounded-3xl p-6 sm:p-7 relative overflow-hidden group">
          <div className="absolute -right-4 -bottom-4 opacity-[0.07] group-hover:opacity-15 group-hover:scale-110 transition-all duration-300 pointer-events-none">
            <Phone className="w-36 h-36 text-emerald-300" />
          </div>
          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-2 max-w-md">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Direct Helpline
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                {copy.mobileCallTitle}
              </h3>
              <p className="text-sm text-slate-300">{copy.mobileCallDesc}</p>
            </div>
            <div className="shrink-0">
              {publicConfig.bolna_inbound_phone ? (
                <a
                  href={`tel:${publicConfig.bolna_inbound_phone}`}
                  className="btn-luminous inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 text-sm font-bold transition"
                >
                  <Phone className="w-4 h-4" />
                  {publicConfig.bolna_inbound_phone}
                </a>
              ) : (
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.06] text-slate-200 text-xs font-semibold border border-white/15">
                  <Clock className="w-3.5 h-3.5 text-emerald-300" />
                  {copy.comingSoon}
                </span>
              )}
            </div>
          </div>
        </TiltCard>

        <TiltCard className="hud-tile rounded-3xl p-6 sm:p-7 relative overflow-hidden group">
          <div className="absolute -right-4 -bottom-4 opacity-[0.07] group-hover:opacity-15 group-hover:scale-110 transition-all duration-300 pointer-events-none">
            <FileText className="w-36 h-36 text-cyan-300" />
          </div>
          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-2 max-w-md">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] text-cyan-300">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                Instant Ticket
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                {copy.formTitle}
              </h3>
              <p className="text-sm text-slate-300">{copy.formDesc}</p>
            </div>
            <div className="shrink-0">
              <button
                onClick={() => setFormOpen(true)}
                className="btn-luminous inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-400 text-slate-950 text-sm font-bold transition cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                {copy.openFormBtn}
                <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>
          </div>
        </TiltCard>
      </section>

      {/* Track Status & Leave Feedback + Recent Complaints */}
      <section className="grid lg:grid-cols-12 gap-6" id="complaint-tracker">
        <div className="lg:col-span-7 hud-tile rounded-3xl p-6 sm:p-7 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-300 mb-1">
                Live Verification &amp; Lookup
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                {copy.trackerTitle}
              </h2>
              <p className="text-sm text-slate-400 mt-0.5">{copy.trackerSubtitle}</p>
            </div>
          </div>

          {/* Unified Pill Search Bar */}
          <form
            onSubmit={handleTrack}
            className="flex flex-col sm:flex-row gap-2 p-1.5 rounded-2xl sm:rounded-full bg-black/35 border border-white/15 focus-within:border-cyan-400/60 focus-within:ring-2 focus-within:ring-cyan-400/25 transition"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="JSA-2026-006 or +919876543215"
                className="w-full pl-11 pr-4 py-2.5 bg-transparent text-white placeholder-slate-400 focus:outline-none text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={trackingLoading}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl sm:rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 hover:from-cyan-300 hover:to-indigo-400 text-slate-950 font-bold text-sm transition shadow-lg shadow-cyan-500/25 cursor-pointer disabled:opacity-70"
            >
              {trackingLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : copy.trackBtn}
            </button>
          </form>

          {trackedError && (
            <div className="flex items-center gap-2 text-sm text-rose-200 bg-rose-500/15 border border-rose-400/30 rounded-2xl p-3.5">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              {trackedError}
            </div>
          )}

          {trackedResult && (
            <div className="space-y-4">
              <div className="glass-subcard rounded-2xl p-5 space-y-4 border-l-4 border-l-cyan-400">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-base text-white">
                        {trackedResult.id}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          STATUS_STYLES[trackedResult.status] ||
                          "bg-slate-500/20 text-slate-200 border-slate-400/30"
                        }`}
                      >
                        {trackedResult.status}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${
                          SEVERITY_STYLES[trackedResult.severity] || ""
                        }`}
                      >
                        {trackedResult.severity}
                      </span>
                      {trackedResult.rating ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-semibold">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {trackedResult.rating}/5
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm text-slate-100 mt-2.5 leading-relaxed">
                      {trackedResult.description}
                    </p>
                    <div className="text-xs text-slate-400 mt-2">
                      {trackedResult.ward} · {trackedResult.category} · Assigned to{" "}
                      <span className="font-semibold text-cyan-200">
                        {trackedResult.department?.name || "Pending"}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => onSelectComplaint(trackedResult.id)}
                    className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-cyan-300 hover:bg-cyan-400/15 hover:border-cyan-400/35 transition cursor-pointer"
                  >
                    {copy.openDetails}
                  </button>
                </div>

                {/* Vertical Glowing Timeline */}
                {trackedResult.status_history?.length > 0 && (
                  <div className="border-t border-white/10 pt-4 space-y-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Status Timeline
                    </div>
                    <div className="border-l-2 border-white/10 pl-4 space-y-3">
                      {trackedResult.status_history.map((h) => (
                        <div key={h.id} className="relative text-sm">
                          <span
                            className={`absolute -left-[23px] top-1 w-3 h-3 rounded-full border-2 border-[#080d1d] ${
                              h.new_status === "Verified"
                                ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]"
                                : "bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)]"
                            }`}
                          />
                          <div className="font-semibold text-slate-100 flex items-center gap-2">
                            {h.new_status === "Verified" ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Clock className="w-3.5 h-3.5 text-cyan-400" />
                            )}
                            {h.new_status}
                            <span className="text-xs font-normal text-slate-400">
                              · {formatTimestamp(h.timestamp)}
                            </span>
                          </div>
                          {h.remarks && (
                            <p className="text-xs text-slate-400 mt-0.5">{h.remarks}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Call Transcripts */}
                {trackedResult.call_logs?.length > 0 && (
                  <div className="border-t border-white/10 pt-3 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <MessageSquareText className="w-3.5 h-3.5" />
                      Call Transcripts ({trackedResult.call_logs.length})
                    </div>
                    {trackedResult.call_logs.map((log) => (
                      <div
                        key={log.id}
                        className="bg-black/40 border border-white/10 rounded-xl p-3.5 text-xs text-slate-200 whitespace-pre-line"
                      >
                        <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 mb-1">
                          {log.direction} call · {formatTimestamp(log.created_at)}
                        </div>
                        {log.transcript}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Confirm Resolution & Feedback Card */}
              {showFeedbackCard && (
                <form
                  onSubmit={handleSubmitFeedback}
                  className="border border-indigo-400/35 bg-gradient-to-br from-indigo-950/70 to-emerald-950/45 rounded-2xl p-5 space-y-4 backdrop-blur-md"
                >
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Confirm Resolution &amp; Feedback
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Let us know whether {trackedResult.id} has actually been resolved.
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIsFixed(true)}
                      className={`flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                        isFixed
                          ? "bg-emerald-400 text-slate-950 border-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.4)]"
                          : "bg-white/5 text-slate-200 border-white/15 hover:bg-white/10"
                      }`}
                    >
                      <ThumbsUp className="w-4 h-4" />
                      Yes, Fixed
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsFixed(false)}
                      className={`flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                        !isFixed
                          ? "bg-rose-500 text-white border-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.4)]"
                          : "bg-white/5 text-slate-200 border-white/15 hover:bg-white/10"
                      }`}
                    >
                      <ThumbsDown className="w-4 h-4" />
                      No, Still Pending
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-200">
                      Your Rating (1–5 Stars)
                    </span>
                    <StarRating value={rating} onChange={setRating} />
                  </div>

                  <textarea
                    rows={2}
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Share optional feedback on resolution quality..."
                    className="w-full px-4 py-2.5 rounded-2xl bg-black/30 border border-white/15 text-white placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400/70"
                  />

                  <button
                    type="submit"
                    disabled={submittingFeedback}
                    className="btn-luminous w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 hover:from-indigo-400 hover:to-cyan-300 text-slate-950 text-xs font-bold transition cursor-pointer disabled:opacity-60"
                  >
                    {submittingFeedback && <Loader2 className="w-4 h-4 animate-spin" />}
                    {submittingFeedback ? "Submitting..." : "Submit Confirmation & Feedback"}
                  </button>
                </form>
              )}
            </div>
          )}

          {!trackedResult && !trackedError && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 pt-1">
              <HelpCircle className="w-4 h-4 text-cyan-400" />
              {copy.tryLookup}
              {["JSA-2026-006", "JSA-2026-001", "JSA-2026-010"].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setQuery(sample);
                    handleTrack(null, sample);
                  }}
                  className="font-mono px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-cyan-300 hover:bg-cyan-400/15 hover:border-cyan-400/35 transition cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity Feed */}
        <div className="lg:col-span-5 hud-tile rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-300 mb-1">
                Live Stream
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                {copy.recentTitle}
              </h2>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
          </div>

          <div className="space-y-3">
            {recentComplaints.map((c) => {
              const accentBar =
                c.severity === "Critical"
                  ? "border-l-rose-400"
                  : c.severity === "High"
                  ? "border-l-orange-400"
                  : "border-l-cyan-400";
              return (
                <button
                  key={c.id}
                  onClick={() => onSelectComplaint(c.id)}
                  className={`group w-full text-left p-4 rounded-2xl bg-white/[0.03] border border-white/10 border-l-4 ${accentBar} hover:border-white/25 hover:bg-white/[0.07] hover:-translate-y-0.5 transition-all cursor-pointer`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-white">
                      {c.id}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        STATUS_STYLES[c.status] || "bg-slate-500/20 text-slate-200 border-slate-400/30"
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-100 mt-2.5 line-clamp-2 leading-relaxed">
                    {c.description}
                  </p>
                  <div className="flex items-center justify-between text-xs text-slate-400 mt-2.5">
                    <span className="font-medium text-slate-300">
                      {c.ward} · {c.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-cyan-300">
                      {formatRelativeTime(c.created_at)}
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <ComplaintFormModal
        isOpen={formOpen}
        initialLanguage={language}
        onClose={() => setFormOpen(false)}
        onCreated={async (created) => {
          await onMutated?.();
          onNotify?.(
            `Registered ${created.id} (${created.department?.name || created.category})`,
            "success"
          );
        }}
        onOpenComplaint={(id) => onSelectComplaint(id)}
      />
    </div>
  );
}
