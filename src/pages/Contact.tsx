import React from 'react';
import Layout from '../components/Layout';
import { Mail, Phone, MapPin } from 'lucide-react';

export default function Contact() {
  return (
    <Layout>
      <div className="max-w-4xl mx-auto py-12 px-6">
        <h1 className="text-4xl font-black mb-8 text-center text-white">Contact Support</h1>
        <p className="text-gray-400 text-center mb-12 max-w-2xl mx-auto">
          Need help with import, export, AI analysis, or your account? Get in touch directly with our team.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12">
          <div className="bg-white/5 border border-white/10 p-8 rounded-3xl flex items-start gap-4">
            <div className="p-3 bg-orange-500/20 text-orange-500 rounded-xl">
              <Phone size={24} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white mb-2">Phone</h3>
              <p className="text-gray-400 mb-2">Call us directly for immediate support.</p>
              <a href="tel:7558137381" className="text-xl font-bold text-orange-500 hover:text-orange-400 transition-colors">7558137381</a>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 p-8 rounded-3xl flex items-start gap-4">
            <div className="p-3 bg-blue-500/20 text-blue-500 rounded-xl">
              <Mail size={24} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white mb-2">Email</h3>
              <p className="text-gray-400 mb-2">Send us your queries and our team will get back to you within 24 hours.</p>
              <a href="mailto:teddycubed@gmail.com" className="text-xl font-bold text-blue-500 hover:text-blue-400 transition-colors">teddycubed@gmail.com</a>
            </div>
          </div>
        </div>

      </div>
    </Layout>
  );
}
