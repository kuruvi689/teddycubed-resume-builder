import React from "react";
import { Link } from "react-router-dom";
import { FileText, Github, Twitter, Linkedin } from "lucide-react";

const Footer: React.FC = () => {
  return (
    <footer className="border-t border-white/10 bg-black/50 backdrop-blur-md py-12">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="col-span-1 md:col-span-2">
            <Link to="/" className="flex items-center gap-3 mb-6 group">
              <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center group-hover:rotate-12 transition-transform shadow-lg shadow-orange-500/20">
                <span className="text-2xl">🧸</span>
              </div>
              <div className="flex flex-col">
                <span className="font-black text-xl tracking-tighter leading-none">
                  Teddy<span className="text-orange-500">³</span>
                </span>
                <span className="text-[10px] text-gray-500 font-medium uppercase tracking-widest mt-0.5">
                  Not readymade. It's Teddymade.
                </span>
              </div>
            </Link>
            <p className="text-white/50 max-w-sm leading-relaxed">
              Empowering college students and job seekers with AI-driven resume analysis, optimization, and professional templates.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-sm uppercase tracking-widest text-white/30 mb-6">Product</h4>
            <ul className="space-y-4">
              <li><Link to="/" className="text-white/70 hover:text-orange-500 transition-colors">Features</Link></li>
              <li><Link to="/" className="text-white/70 hover:text-orange-500 transition-colors">Templates</Link></li>
              <li><Link to="/" className="text-white/70 hover:text-orange-500 transition-colors">Pricing</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-sm uppercase tracking-widest text-white/30 mb-6">Connect</h4>
            <div className="flex flex-col gap-3 mb-6 flex-wrap">
               <a href="mailto:teddycubed@gmail.com" className="text-white/70 hover:text-orange-500 transition-colors text-sm">teddycubed@gmail.com</a>
               <a href="tel:7558137381" className="text-white/70 hover:text-orange-500 transition-colors text-sm">7558137381</a>
            </div>
            <div className="flex items-center gap-4">
              <a href="#" className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center hover:bg-orange-500/20 hover:text-orange-500 transition-all">
                <Github className="w-5 h-5" />
              </a>
              <a href="#" className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center hover:bg-orange-500/20 hover:text-orange-500 transition-all">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="#" className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center hover:bg-orange-500/20 hover:text-orange-500 transition-all">
                <Linkedin className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-white/30 text-sm">
            &copy; {new Date().getFullYear()} Teddy³. Not readymade. It's Teddymade.
          </p>
          <div className="flex items-center gap-8">
            <Link to="/contact" className="text-white/30 hover:text-white transition-colors text-sm">Contact Sales</Link>
            <Link to="/privacy" className="text-white/30 hover:text-white transition-colors text-sm">Privacy Policy</Link>
            <Link to="/terms" className="text-white/30 hover:text-white transition-colors text-sm">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
