import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LiveTimepiece from "@/components/timepiece/LiveTimepiece";

export const metadata = {
  title: "概念錶互動展示",
  description: "FORMOSA31 概念錶：即時走時的 3D 錶盤、日光與夜光切換、逐層拆解的機芯，以及製錶師目鏡放大。",
  robots: { index: false, follow: false },
};

export default function TimepiecePage() {
  return (
    <div style={{ background: "#0A0F18" }}>
      <Header active="timepiece" />
      <LiveTimepiece />
      <Footer />
    </div>
  );
}
