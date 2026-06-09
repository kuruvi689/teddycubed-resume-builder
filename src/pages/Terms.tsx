import React from 'react';
import Layout from '../components/Layout';

export default function Terms() {
  return (
    <Layout>
      <div className="max-w-4xl mx-auto py-12 px-6">
        <h1 className="text-4xl font-black mb-8">Terms and Conditions</h1>
        
        <div className="space-y-8 text-gray-300">
          <section>
            <h2 className="text-2xl font-bold text-white mb-4">1. Acceptance of Terms</h2>
            <p>
              By accessing and using Teddy³ ("the Service"), you agree to be bound by these Terms and Conditions. If you disagree with any part of these terms, you may not access the Service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">2. Use of Service</h2>
            <p>
              You are responsible for safeguarding your account and any activities or actions under your account. You agree not to use the Service for any unlawful purpose or in any way that interrupts, damages, or impairs the service. You may not claim false academic or professional credentials.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">3. Free Launch Access</h2>
            <p>
              Teddy³ is available free during the launch period. To keep the service stable and fair, AI-powered imports and analysis may be rate limited.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">4. AI Disclaimer</h2>
            <p>
              Our AI analysis provides suggestions and ATS scoring estimations. While we strive for high accuracy, we do not guarantee job placement or flawless parsing by all external employer candidate tracking systems. Review all generated content before submission.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">5. Limitation of Liability</h2>
            <p>
              In no event shall Teddy³, nor its directors, employees, or partners, be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from your access to or use of or inability to access or use the Service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">6. Contact Information</h2>
            <p>
              If you have any questions about these Terms, please contact us at: <a href="mailto:teddycubed@gmail.com" className="text-orange-500 hover:underline">teddycubed@gmail.com</a>
            </p>
          </section>
        </div>
      </div>
    </Layout>
  );
}
