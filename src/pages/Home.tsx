import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, signInWithGoogle } from '../firebase';
import { motion, useScroll, useTransform, useMotionValue, useInView, useSpring } from 'motion/react';
import { 
  Sparkles, 
  FileText, 
  Zap, 
  ShieldCheck, 
  Download, 
  Layout as LayoutIcon, 
  ChevronRight,
  CheckCircle2,
  Star
} from 'lucide-react';

import Layout from '../components/Layout';

function AnimatedStat({ value, suffix='' }: { value: number, suffix?: string }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, { duration: 1500 });
  const [displayValue, setDisplayValue] = React.useState(0);

  React.useEffect(() => {
    if (isInView) {
      motionValue.set(value);
    }
  }, [isInView, motionValue, value]);

  React.useEffect(() => {
    return springValue.on("change", (latest) => {
      setDisplayValue(Math.floor(latest));
    });
  }, [springValue]);

  return <span ref={ref}>{displayValue}{suffix}</span>;
}

export default function Home() {
  const [user] = useAuthState(auth);
  const [loginError, setLoginError] = React.useState('');
  const navigate = useNavigate();

  // Scroll Parallax (Pattern 5)
  const { scrollY } = useScroll();
  const bgY = useTransform(scrollY, [0, 500], [0, 150]);
  const heroOpacity = useTransform(scrollY, [0, 300], [1, 0]);
  const heroY = useTransform(scrollY, [0, 300], [0, -80]);

  // Mouse Reactive 3D Card (Pattern 4)
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useTransform(tiltY, [-100, 100], [12, -12]);
  const rotateY = useTransform(tiltX, [-100, 100], [-12, 12]);

  const handleMouse = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    tiltX.set(e.clientX - rect.left - rect.width / 2);
    tiltY.set(e.clientY - rect.top - rect.height / 2);
  };
  const resetMouse = () => { tiltX.set(0); tiltY.set(0); };

  const staggerContainer = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.08 } }
  };
  const staggerItem = {
    hidden: { opacity: 0, y: 24 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25,0.46,0.45,0.94] } }
  };

  const handleGetStarted = async () => {
    setLoginError('');
    if (user) {
      navigate('/dashboard');
    } else {
      try {
        await signInWithGoogle();
        navigate('/dashboard');
      } catch (error) {
        console.error("Login failed:", error);
        setLoginError(error instanceof Error ? error.message : 'Login failed. Please try again.');
      }
    }
  };

  return (
    <Layout>
      <div className="text-white overflow-hidden">
        {/* Hero Section */}
        <section className="relative min-h-[90vh] flex items-center px-6 overflow-hidden">
          {/* Depth Illusion Background */}
          <motion.div style={{ y: bgY }} className="absolute inset-0 bg-[#0A0A0A] -z-10" />
          <div 
            className="absolute inset-0 opacity-[0.04] pointer-events-none -z-10" 
            style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")" }}
          />

          <motion.div 
            style={{ opacity: heroOpacity, y: heroY }}
            className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center"
          >
            {/* Left Column Content */}
            <motion.div 
              variants={staggerContainer}
              initial="hidden"
              animate="show"
              className="space-y-8 relative z-10"
            >
              <motion.div 
                variants={staggerItem}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#161616] border border-[#2A2A2A] rounded-full text-sm font-medium text-[#F97316] shadow-[0_4px_16px_rgba(0,0,0,0.5)]"
              >
                <Sparkles size={16} />
                <span>AI-Powered Resume Builder</span>
              </motion.div>

              <motion.h1 
                variants={staggerItem}
                className="text-6xl md:text-8xl font-black tracking-tight leading-none text-white text-[56pt]"
              >
                Build Resumes <br />
                that <span className="inline-flex animate-text-shimmer bg-[linear-gradient(110deg,#f97316,45%,#fcd34d,55%,#f97316)] bg-[length:250%_100%] bg-clip-text text-transparent">Get Hired.</span>
              </motion.h1>

              <motion.div
                variants={staggerItem}
                className="text-[#F97316] font-bold tracking-[0.2em] uppercase text-[12pt]"
              >
                Not readymade. It's Teddymade.
              </motion.div>

              <motion.p 
                variants={staggerItem}
                className="text-xl text-[#A3A3A3] max-w-lg leading-relaxed text-[16pt]"
              >
                Leverage Groq AI to optimize your resume for ATS, detect plagiarism, and generate professional content in seconds.
              </motion.p>
              {loginError && (
                <motion.div
                  variants={staggerItem}
                  className="max-w-xl rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-100"
                >
                  {loginError}
                </motion.div>
              )}

              <motion.div 
                variants={staggerItem}
                className="flex flex-col sm:flex-row items-center gap-4 pt-4"
              >
                <motion.button 
                  onClick={handleGetStarted}
                  whileHover={{ scale: 1.03, backgroundColor: '#ea6c10' }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                  className="w-full sm:w-auto px-8 py-4 bg-[#F97316] text-white font-black rounded-xl text-lg flex items-center justify-center gap-3 shadow-[0_8px_32px_rgba(249,115,22,0.4)]"
                >
                  Get Started Free <ChevronRight size={20} />
                </motion.button>
                <motion.button 
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                  className="w-full sm:w-auto px-8 py-4 bg-[#161616] border border-[#2A2A2A] rounded-xl font-bold text-lg hover:border-[#F97316] hover:text-[#F97316] transition-colors"
                >
                  View Templates
                </motion.button>
              </motion.div>
            </motion.div>

            {/* Right Column 3D Floating Resume Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, rotateY: 20 }}
              animate={{ opacity: 1, scale: 1, rotateY: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="hidden lg:flex justify-center perspective-[1000px] relative z-10"
            >
              <div 
                className="relative w-full max-w-[400px]"
                onMouseMove={handleMouse}
                onMouseLeave={resetMouse}
              >
                {/* 3D Wrapper */}
                <motion.div 
                  style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
                  className="bg-[#161616] border border-[#2A2A2A] rounded-2xl p-6 shadow-[0_20px_60px_rgba(0,0,0,0.8)] relative isolate cursor-crosshair overflow-hidden"
                >
                  {/* Subtle Top Glow inside card */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-1/2 bg-[#F97316]/10 blur-[50px] -z-10 rounded-full pointer-events-none" />

                  {/* Faux Resume Content */}
                  <div className="space-y-6 opacity-80" style={{ transform: 'translateZ(30px)' }}>
                    <div className="flex gap-4 items-center">
                      <div className="w-16 h-16 rounded-full bg-[#2A2A2A] flex items-center justify-center border border-[#F97316]/30">
                         <span className="text-2xl">👨‍💻</span>
                      </div>
                      <div className="space-y-2 flex-1">
                        <div className="h-4 w-3/4 bg-[#FFFFFF]/20 rounded-md"></div>
                        <div className="h-3 w-1/2 bg-[#A3A3A3]/20 rounded-md"></div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="h-3 w-full bg-[#2A2A2A] rounded-md"></div>
                      <div className="h-3 w-5/6 bg-[#2A2A2A] rounded-md"></div>
                      <div className="h-3 w-4/6 bg-[#2A2A2A] rounded-md"></div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[#2A2A2A]">
                       <div className="p-3 bg-[#0A0A0A] rounded-xl border border-[#2A2A2A]">
                          <div className="text-[#A3A3A3] text-xs font-bold uppercase tracking-widest mb-1">ATS Score</div>
                          <div className="text-2xl font-black text-[#F97316]">
                            <AnimatedStat value={98} suffix="%" />
                          </div>
                       </div>
                       <div className="p-3 bg-[#0A0A0A] rounded-xl border border-[#2A2A2A]">
                          <div className="text-[#A3A3A3] text-xs font-bold uppercase tracking-widest mb-1">Keywords</div>
                          <div className="text-2xl font-black text-white">
                            <AnimatedStat value={24} />
                          </div>
                       </div>
                    </div>
                  </div>
                </motion.div>
                {/* Floating decor */}
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: [0, -10, 0], opacity: 1 }}
                  transition={{ delay: 1, duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -bottom-6 -right-6 p-4 bg-[#161616] border border-[#2A2A2A] rounded-2xl shadow-xl flex items-center gap-3 backdrop-blur-md"
                  style={{ transform: 'translateZ(50px)' }}
                >
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                  <span className="font-bold text-sm text-white">Groq AI Active</span>
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        </section>

        {/* Social Proof */}
        <section className="border-t border-[#2A2A2A] bg-[#0A0A0A]">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="py-12 overflow-hidden w-full relative"
          >
            <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-[#0A0A0A] to-transparent z-10"></div>
            <div className="absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-[#0A0A0A] to-transparent z-10"></div>
            <div className="flex w-fit animate-marquee whitespace-nowrap gap-20 opacity-40 grayscale hover:grayscale-0 transition-all duration-500">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex gap-20 items-center">
                  <span className="text-2xl font-bold tracking-widest text-[#A3A3A3]">GOOGLE</span>
                  <span className="text-2xl font-bold tracking-widest text-[#A3A3A3]">MICROSOFT</span>
                  <span className="text-2xl font-bold tracking-widest text-[#A3A3A3]">AMAZON</span>
                  <span className="text-2xl font-bold tracking-widest text-[#A3A3A3]">DELOITTE</span>
                  <span className="text-2xl font-bold tracking-widest text-[#A3A3A3]">INFOSYS</span>
                </div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* Features Grid */}
        <section className="py-32 px-6 relative z-10">
          <div className="max-w-7xl mx-auto space-y-20">
            <div className="text-center space-y-4">
              <h2 className="text-4xl font-black tracking-tight text-[36pt] text-white">Engineered for Success</h2>
              <p className="text-[#A3A3A3] text-xl">Everything you need to land your dream job, powered by cutting-edge AI.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                {
                  icon: <Zap className="text-[#F97316]" size={32} />,
                  title: "Groq AI Optimization",
                  desc: "Real-time ATS scoring and content enhancement using the world's fastest AI engine."
                },
                {
                  icon: <LayoutIcon className="text-blue-500" size={32} />,
                  title: "5 Pro Templates",
                  desc: "Industry-specific designs for Consulting, Tech, Finance, IT, and Creative roles."
                },
                {
                  icon: <ShieldCheck className="text-green-500" size={32} />,
                  title: "Plagiarism Detection",
                  desc: "Ensure your resume is 100% unique and professional with built-in plagiarism checks."
                },
                {
                  icon: <Download className="text-purple-500" size={32} />,
                  title: "Multi-Format Export",
                  desc: "Download your resume in PDF or professional Word (.docx) formats instantly."
                },
                {
                  icon: <FileText className="text-red-500" size={32} />,
                  title: "DOCX Import",
                  desc: "Already have a resume? Upload your DOCX and let our AI extract and optimize it."
                },
                {
                  icon: <Star className="text-yellow-500" size={32} />,
                  title: "ATS-Friendly",
                  desc: "Our templates are rigorously tested to pass through modern Applicant Tracking Systems."
                }
              ].map((feature, idx) => (
                <motion.div 
                  key={idx}
                  whileHover={{ y: -8, scale: 1.02 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                  className="card p-8 bg-[#161616] border border-[#2A2A2A] rounded-[24px] space-y-4 overflow-hidden relative group"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-[#F97316]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="p-4 bg-[#0A0A0A] rounded-2xl w-fit border border-[#2A2A2A] relative z-10">{feature.icon}</div>
                  <h3 className="text-2xl font-bold text-white relative z-10">{feature.title}</h3>
                  <p className="text-[#A3A3A3] leading-relaxed relative z-10">{feature.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Free Launch Section */}
        <section className="py-32 px-6">
          <div className="max-w-5xl mx-auto space-y-16">
            <div className="text-center space-y-4">
              <h2 className="text-4xl font-black tracking-tight text-[36pt] text-white">Birthday Launch Gift</h2>
              <p className="text-[#A3A3A3] text-xl">Build, import, improve, and export your resume free during the launch.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Launch Plan */}
              <div className="p-10 bg-[#161616] border border-[#2A2A2A] rounded-3xl space-y-8 relative overflow-hidden group">
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-white">Free Launch</h3>
                  <p className="text-4xl font-black text-white">Free <span className="text-lg text-[#A3A3A3] font-medium">/ launch</span></p>
                </div>
                <ul className="space-y-4">
                  {["DOCX Resume Import", "All 5 Professional Templates", "AI Analysis", "PDF and Word Export"].map((item, i) => (
                    <li key={i} className="flex items-center gap-3 text-[#A3A3A3]">
                      <CheckCircle2 className="text-[#F97316]" size={18} /> {item}
                    </li>
                  ))}
                </ul>
                <motion.button 
                  onClick={handleGetStarted}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                  className="w-full py-4 bg-[#2A2A2A] hover:bg-[#A3A3A3]/20 rounded-2xl font-bold transition-colors text-white"
                >
                  Get Started
                </motion.button>
              </div>

              {/* Review Plan */}
              <motion.div 
                whileHover={{ y: -8 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                className="p-10 bg-gradient-to-br from-[#F97316] to-red-600 rounded-3xl space-y-8 relative overflow-hidden shadow-[0_8px_32px_rgba(249,115,22,0.4)]"
              >
                <div className="absolute top-4 right-4 px-3 py-1 bg-white/20 rounded-full text-xs font-bold tracking-widest uppercase text-white">Free</div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-white">Return Gift</h3>
                  <p className="text-4xl font-black text-white">Review <span className="text-lg text-white/80 font-medium">/ if it helps</span></p>
                </div>
                <ul className="space-y-4">
                  {[
                    "No Payment Gate", 
                    "Free Unlock After Export",
                    "Advanced AI Intelligence", 
                    "Plagiarism Detection", 
                    "DOCX & PDF Export",
                    "Leave a Review if it Helps"
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3 text-white">
                      <CheckCircle2 className="text-white" size={18} /> {item}
                    </li>
                  ))}
                </ul>
                <motion.button 
                  onClick={handleGetStarted}
                  whileHover={{ scale: 1.03, backgroundColor: '#f3f4f6' }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                  className="w-full py-4 bg-[#FFFFFF] text-[#F97316] font-black rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
                >
                  Start Free
                </motion.button>
              </motion.div>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
