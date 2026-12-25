import { useEffect, useState } from "react";
import {
  Shield,
  Lock,
  Radar,
  Smartphone,
  Link2,
  FileCheck,
  Download,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export const MOBILE_ARMOR_APK_URL =
  "https://github.com/outstandingom/growhaz-android-verify/releases/download/v2.0.0/growhaz-verify-armor-v2.0.0.apk";
export const MOBILE_ARMOR_RELEASE_URL =
  "https://github.com/outstandingom/growhaz-android-verify/releases/tag/v2.0.0";
const LATEST_RELEASE_API =
  "https://api.github.com/repos/outstandingom/growhaz-android-verify/releases/latest";

export interface LatestMobileArmorRelease {
  version: string;
  apkUrl: string;
  releaseUrl: string;
  sizeLabel: string;
}

const DEFAULT_RELEASE: LatestMobileArmorRelease = {
  version: "v2.0.0",
  apkUrl: MOBILE_ARMOR_APK_URL,
  releaseUrl: MOBILE_ARMOR_RELEASE_URL,
  sizeLabel: "83.7 MB",
};

let cachedRelease: LatestMobileArmorRelease | null = null;
let inflightPromise: Promise<LatestMobileArmorRelease> | null = null;

async function fetchLatestRelease(): Promise<LatestMobileArmorRelease> {
  if (cachedRelease) return cachedRelease;
  if (!inflightPromise) {
    inflightPromise = fetch(LATEST_RELEASE_API, {
      headers: { Accept: "application/vnd.github+json" },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !data.tag_name) return DEFAULT_RELEASE;
        const assets = Array.isArray(data.assets) ? data.assets : [];
        const apkAsset =
          assets.find(
            (a: { name?: string; browser_download_url?: string }) =>
              typeof a?.name === "string" &&
              a.name.endsWith(".apk") &&
              !a.name.endsWith("-latest.apk")
          ) ||
          assets.find(
            (a: { name?: string }) =>
              typeof a?.name === "string" && a.name.endsWith(".apk")
          );
        if (!apkAsset?.browser_download_url) return DEFAULT_RELEASE;
        const sizeLabel =
          typeof apkAsset.size === "number" && apkAsset.size > 0
            ? `${(apkAsset.size / (1024 * 1024)).toFixed(1)} MB`
            : DEFAULT_RELEASE.sizeLabel;
        cachedRelease = {
          version: String(data.tag_name),
          apkUrl: String(apkAsset.browser_download_url),
          releaseUrl: String(data.html_url || DEFAULT_RELEASE.releaseUrl),
          sizeLabel,
        };
        return cachedRelease;
      })
      .catch(() => DEFAULT_RELEASE);
  }
  return inflightPromise;
}

export function useLatestMobileArmorRelease(): LatestMobileArmorRelease {
  const [release, setRelease] = useState<LatestMobileArmorRelease>(
    cachedRelease ?? DEFAULT_RELEASE
  );

  useEffect(() => {
    let active = true;
    fetchLatestRelease().then((latest) => {
      if (active) setRelease(latest);
    });
    return () => {
      active = false;
    };
  }, []);

  return release;
}

const features = [
  {
    icon: Shield,
    title: "Live Outgoing DNS & Tracker Blocker",
    description:
      "Monitors every domain your apps contact via a local DNS-only VPN, shows what data is transferred and why threats are blocked, and supports custom Allow/Block rules.",
  },
  {
    icon: Lock,
    title: "OTP, Messages & Google Verification Protection",
    description:
      "Automatically bypasses Google Play Services, SMS/RCS, WhatsApp, Telegram, and banking/UPI auth so OTPs and incoming messages are never delayed or blocked.",
  },
  {
    icon: Radar,
    title: "Remote Access & Message-Spy Trace",
    description:
      "Detects active screen mirroring, third-party Accessibility control, Notification Listeners reading OTPs, Device Admins, AnyDesk/TeamViewer/RustDesk, ADB debugging, proxies, and 21 remote relay servers.",
  },
  {
    icon: Smartphone,
    title: "App Data-Exposure & Tracker SDK Audit",
    description:
      "Fast 3-column app icon grid scans installed and sideloaded APKs to show why each app is risky, what data active permissions and 16 embedded tracker SDKs can send, with 1-tap permission fixes and live score updates.",
  },
  {
    icon: Link2,
    title: "Suspicious Link & Phishing Guard",
    description:
      "Unwraps hidden redirects, flags raw IPs, lookalike punycode domains, direct APK downloads, and bank/UPI impersonation. Share any link from WhatsApp, SMS, or Chrome straight to GrowHaz.",
  },
  {
    icon: FileCheck,
    title: "Document Verification + Native Profile & Reports",
    description:
      "100% native zero-lag experience with on-device ML Kit OCR (English & Hindi), QR scanning, word-hash tamper detection, plus native Overview, Profile, Security Reports, and Services tabs.",
  },
];

const installSteps = [
  { step: "1", text: "Tap Download APK below" },
  { step: "2", text: "Allow \"Install unknown apps\" in Android" },
  { step: "3", text: "Open app & activate Mobile Armor (no login required)" },
];

export function MobileArmorDownloadSection() {
  const latest = useLatestMobileArmorRelease();

  return (
    <div
      id="mobile-armor-app"
      className="tech-corner-card max-w-6xl mx-auto bg-white border border-[#134371]/15 rounded-2xl p-5 sm:p-8 shadow-sm"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 pb-6 border-b border-[#134371]/15">
        <div className="flex items-start gap-4 max-w-2xl">
          <div className="w-14 h-14 shrink-0 rounded-xl bg-[#F4F7FA] border border-[#134371]/15 flex items-center justify-center p-2">
            <img
              src="/growhaz-logo.webp"
              alt="GrowHaz Verify & Mobile Armor Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#134371] border border-[#DB0D75]/70 text-white">
              <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white">
                Official Android App · {latest.version}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-black uppercase tracking-tight text-[#134371]">
              GrowHaz Verify &amp;{" "}
              <span className="text-[#DB0D75]">Mobile Armor</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#2B4563] leading-relaxed">
              All-in-one Android security shield, remote-access tracer, offline
              OCR document verifier, and full GrowHaz web portal in one native
              app.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 shrink-0">
          <a
            href={latest.apkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto"
          >
            <Button
              size="lg"
              className="w-full sm:w-auto bg-[#DB0D75] hover:bg-[#B80A62] text-white font-semibold rounded-md gap-2"
            >
              <Download className="w-4 h-4" />
              Download Android APK ({latest.version})
            </Button>
          </a>
          <a
            href={latest.releaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto"
          >
            <Button
              variant="outline"
              size="lg"
              className="w-full sm:w-auto bg-transparent border-[1.5px] border-[#134371] text-[#134371] hover:bg-[#134371] hover:text-white font-semibold rounded-md gap-2"
            >
              Release Notes
              <ExternalLink className="w-4 h-4" />
            </Button>
          </a>
        </div>
      </div>

      {/* Meta Line */}
      <p className="mt-4 text-xs font-medium text-[#546E8A]">
        Android 8.0+ (API 26–36) · {latest.sizeLabel} · Free · Always Latest
        Release · No Login Required for Mobile Armor
      </p>

      {/* 6 Feature Cards */}
      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {features.map((feature) => {
          const Icon = feature.icon;
          return (
            <div
              key={feature.title}
              className="rounded-xl bg-[#F4F7FA] border border-[#134371]/15 p-4 flex flex-col gap-2.5"
            >
              <div className="w-10 h-10 rounded-lg bg-white border border-[#134371]/15 flex items-center justify-center text-[#134371]">
                <Icon className="w-5 h-5 text-[#DB0D75]" />
              </div>
              <h3 className="text-sm font-bold text-[#134371]">
                {feature.title}
              </h3>
              <p className="text-xs text-[#2B4563] leading-relaxed">
                {feature.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* 3-Step Quick Install Strip */}
      <div className="mt-6 rounded-xl bg-[#134371] text-white p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {installSteps.map((item) => (
            <div key={item.step} className="flex items-center gap-3">
              <span className="w-7 h-7 shrink-0 rounded-full bg-[#DB0D75] text-white text-xs font-black flex items-center justify-center">
                {item.step}
              </span>
              <span className="text-xs sm:text-sm font-medium text-[#D8E2EB]">
                {item.text}
              </span>
            </div>
          ))}
          <div className="hidden xl:flex items-center gap-1.5 text-xs font-semibold text-white shrink-0">
            <CheckCircle2 className="w-4 h-4 text-[#DB0D75]" />
            Verified GitHub Release
          </div>
        </div>
      </div>
    </div>
  );
}
