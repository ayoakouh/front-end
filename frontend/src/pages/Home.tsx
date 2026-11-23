import { Link } from 'react-router-dom'
import Footer from "../components/footer"
import Header from "../components/header"

export default function Home() {
  return (
    <div className="min-h-screen bg-[#0c0d12] text-slate-200 antialiased selection:bg-indigo-600 selection:text-white">
    <Header />
      <main>

        <section className="pt-24 pb-28 text-center px-6">
          <div className="max-w-3xl mx-auto flex flex-col items-center">
            <span className="tracking-[0.16em] text-[0.6875rem] text-slate-400 font-medium uppercase mb-8 block">
              A NETWORK BUILT ON SUBSTANCE
            </span>
            <h1 className="font-serif tracking-[-0.02em] text-5xl sm:text-6xl md:text-[4.25rem] leading-[1.08] font-normal text-white mb-6">
              Share what you<br />actually know.
            </h1>
            <p className="text-base sm:text-[17px] leading-relaxed text-slate-400 font-normal max-w-xl mb-9">
              A home for verified minds to share deep knowledge, find their peers, and turn expertise into meaningful conversation.
            </p>
            
            <div className="flex items-center justify-center gap-4 mb-7">
              <Link 
                to="/register"
                className="inline-flex items-center justify-center px-6 py-2.5 rounded-lg bg-[#6366f1] hover:bg-[#5254e2] text-white text-sm font-medium transition-all shadow-sm"
              >
                Get Started
              </Link>
              <Link 
                to="/login"
                className="inline-flex items-center justify-center px-6 py-2.5 rounded-lg bg-[#11131a] hover:bg-[#1a1d27] text-slate-200 text-sm font-medium border border-white/10 transition-all"
              >
                Log In
              </Link>
            </div>
            
            <p className="text-xs text-slate-400 tracking-wide font-normal">
              Your knowledge. Verified. Not your follower count.
            </p>
          </div>
        </section>

        <section className="py-20 px-6" id="difference">
          <div className="max-w-6xl mx-auto">
            <h2 className="font-serif tracking-[-0.02em] text-3xl sm:text-4xl text-center text-white font-normal mb-14">
              Less noise. More knowledge.
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

              <div className="bg-[#151720] border border-white/[0.07] rounded-[0.875rem] p-8 sm:p-9 flex flex-col justify-start">
                <div className="text-indigo-400 mb-6">
                  <svg aria-hidden="true" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" strokeLinecap="round" strokeLinejoin="round"></path>
                  </svg>
                </div>
                <h3 className="text-white font-semibold text-lg mb-3">Verified Expertise</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Your knowledge speaks first. An AI-powered interview verifies the experience behind every voice.
                </p>
              </div>

              <div className="bg-[#151720] border border-white/[0.07] rounded-[0.875rem] p-8 sm:p-9 flex flex-col justify-start">
                <div className="text-indigo-400 mb-6">
                  <svg aria-hidden="true" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" strokeLinecap="round" strokeLinejoin="round"></path>
                  </svg>
                </div>
                <h3 className="text-white font-semibold text-lg mb-3">Real Connections</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Find people who understand your field—and challenge you to see beyond it.
                </p>
              </div>

              <div className="bg-[#151720] border border-white/[0.07] rounded-[0.875rem] p-8 sm:p-9 flex flex-col justify-start">
                <div className="text-indigo-400 mb-6">
                  <svg aria-hidden="true" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" strokeLinecap="round" strokeLinejoin="round"></path>
                  </svg>
                </div>
                <h3 className="text-white font-semibold text-lg mb-3">Deep Conversations</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Go past the headline. Share ideas worth reading and have discussions worth staying for.
                </p>
              </div>

            </div>
          </div>
        </section>

        <section className="py-20 px-6" id="how-it-works">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between mb-12 gap-4">
              <h2 className="font-serif tracking-[-0.02em] text-3xl sm:text-4xl text-white font-normal">
                Your expertise belongs here.
              </h2>
              <span className="tracking-[0.16em] text-[0.6875rem] text-slate-400 font-medium uppercase">
                THREE STEPS. A HIGHER STANDARD.
              </span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-[#151720] border border-white/[0.07] rounded-[0.875rem] p-8 sm:p-9 flex flex-col justify-start">
                <span className="font-serif tracking-[-0.02em] text-indigo-400 text-3xl sm:text-4xl font-normal mb-5 block">01</span>
                <h3 className="text-white font-semibold text-lg mb-3">Sign Up</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Create your profile. Tell us what you know and where your curiosity takes you.
                </p>
              </div>

              <div className="bg-[#151720] border border-white/[0.07] rounded-[0.875rem] p-8 sm:p-9 flex flex-col justify-start">
                <span className="font-serif tracking-[-0.02em] text-indigo-400 text-3xl sm:text-4xl font-normal mb-5 block">02</span>
                <h3 className="text-white font-semibold text-lg mb-3">Pass the AI Interview</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  A thoughtful conversation, not a checklist. Show the depth of your expertise.
                </p>
              </div>

              <div className="bg-[#151720] border border-white/[0.07] rounded-[0.875rem] p-8 sm:p-9 flex flex-col justify-start">
                <span className="font-serif tracking-[-0.02em] text-indigo-400 text-3xl sm:text-4xl font-normal mb-5 block">03</span>
                <h3 className="text-white font-semibold text-lg mb-3">Start Posting</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Earn your verified badge and contribute to a community that values substance.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 pb-28 px-6" id="community">
          <div className="max-w-6xl mx-auto">
            <h2 className="font-serif tracking-[-0.02em] text-3xl sm:text-4xl text-center text-white font-normal mb-14">
              In good, thoughtful company.
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              <div className="bg-[#151720] border border-white/[0.07] rounded-[0.875rem] p-8 sm:p-9 flex flex-col justify-between">
                <blockquote className="font-serif tracking-[-0.02em] text-lg sm:text-[19px] leading-relaxed text-slate-200 mb-9 font-normal">
                  “Finally, a place where the depth of your work matters more than the reach of your posts.”
                </blockquote>
                <div className="flex items-center space-x-3.5 pt-2">
                  <div className="w-10 h-10 rounded-full bg-slate-800/80 border border-white/10 flex items-center justify-center text-xs font-semibold text-slate-300 shrink-0">
                    MC
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-medium text-white leading-tight">Maya Chen</div>
                    <div className="text-xs text-amber-500/90 font-normal mt-0.5">Verified · Machine Learning</div>
                  </div>
                </div>
              </div>

              <div className="bg-[#151720] border border-white/[0.07] rounded-[0.875rem] p-8 sm:p-9 flex flex-col justify-between">
                <blockquote className="font-serif tracking-[-0.02em] text-lg sm:text-[19px] leading-relaxed text-slate-200 mb-9 font-normal">
                  “The best conversations I’ve had online started with people who actually know their craft.”
                </blockquote>
                <div className="flex items-center space-x-3.5 pt-2">
                  <div className="w-10 h-10 rounded-full bg-slate-800/80 border border-white/10 flex items-center justify-center text-xs font-semibold text-slate-300 shrink-0">
                    EM
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-medium text-white leading-tight">Elias Morgan</div>
                    <div className="text-xs text-amber-500/90 font-normal mt-0.5">Verified · Systems Engineering</div>
                  </div>
                </div>
              </div>

              <div className="bg-[#151720] border border-white/[0.07] rounded-[0.875rem] p-8 sm:p-9 flex flex-col justify-between">
                <blockquote className="font-serif tracking-[-0.02em] text-lg sm:text-[19px] leading-relaxed text-slate-200 mb-9 font-normal">
                  “I came to share what I know. I stayed for everything I didn’t.”
                </blockquote>
                <div className="flex items-center space-x-3.5 pt-2">
                  <div className="w-10 h-10 rounded-full bg-slate-800/80 border border-white/10 flex items-center justify-center text-xs font-semibold text-slate-300 shrink-0">
                    AO
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-medium text-white leading-tight">Amara Okafor</div>
                    <div className="text-xs text-amber-500/90 font-normal mt-0.5">Verified · Behavioral Science</div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}