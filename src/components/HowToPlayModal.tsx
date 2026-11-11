import React, { useState } from 'react';
import {
  X,
  BookOpen,
  Clock,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Zap,
  CheckCircle2,
  Dice5,
  Calculator,
  Play
} from 'lucide-react';
import { sounds } from '../utils/audio';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ isOpen, onClose }) => {
  const [currentSlide, setCurrentSlide] = useState<number>(0);

  // Interactive state for tutorial mini-widgets
  const [testBetAmount, setTestBetAmount] = useState<number>(100);
  const [testColor, setTestColor] = useState<'green' | 'violet' | 'red'>('violet');
  const [testSize, setTestSize] = useState<'big' | 'small'>('big');
  const [testNumber, setTestNumber] = useState<number>(7);
  const [testMultiplier, setTestMultiplier] = useState<number>(5);
  const [demoFreezeActive, setDemoFreezeActive] = useState<boolean>(false);

  if (!isOpen) return null;

  const slides = [
    {
      id: 'timing',
      badge: 'Step 1 of 6',
      title: '60s Round & 55s Freeze Point',
      subtitle: 'Understanding the round lifecycle & timing lock',
      icon: Clock,
      color: 'text-rose-600',
    },
    {
      id: 'colors',
      badge: 'Step 2 of 6',
      title: 'Color Prediction (2x & 4.5x)',
      subtitle: 'Green, Violet, and Red winning conditions',
      icon: Sparkles,
      color: 'text-emerald-600',
    },
    {
      id: 'size',
      badge: 'Step 3 of 6',
      title: 'Size Speculation: Big vs Small',
      subtitle: '50/50 probability with 2x payout multiplier',
      icon: Zap,
      color: 'text-amber-600',
    },
    {
      id: 'numbers',
      badge: 'Step 4 of 6',
      title: 'Single Number Balls (0-9)',
      subtitle: 'High risk, massive 9x super return',
      icon: Dice5,
      color: 'text-purple-600',
    },
    {
      id: 'betslip',
      badge: 'Step 5 of 6',
      title: 'Bet Slip & Multipliers',
      subtitle: 'Base contracts, quantities, and quick multipliers',
      icon: Calculator,
      color: 'text-sky-600',
    },
    {
      id: 'engine',
      badge: 'Step 6 of 6',
      title: 'Risk Minimization Engine',
      subtitle: 'How automated house liability resolution works',
      icon: ShieldAlert,
      color: 'text-rose-600',
    },
  ];

  const handleNext = () => {
    sounds.playClick();
    if (currentSlide < slides.length - 1) {
      setCurrentSlide((prev) => prev + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    sounds.playClick();
    if (currentSlide > 0) {
      setCurrentSlide((prev) => prev - 1);
    }
  };

  const handleJumpTo = (index: number) => {
    sounds.playClick();
    setCurrentSlide(index);
  };

  const triggerFreezeDemo = () => {
    sounds.playFreezeWarning();
    setDemoFreezeActive(true);
    setTimeout(() => {
      setDemoFreezeActive(false);
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white border-2 border-slate-200/90 dark:bg-[#10243e] dark:border-[#1c406d] rounded-2xl p-5 sm:p-6 shadow-2xl flex flex-col justify-between max-h-[92vh] overflow-hidden relative text-slate-900 dark:text-white">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#1c406d] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-[#15325b] border border-blue-200 dark:border-[#1c406d] flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-[#0066cc] dark:text-[#23a8ff]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Interactive Game Guide</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#0066cc] dark:text-cyan-300 border border-blue-200 dark:border-blue-800">
                  {slides[currentSlide].badge}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Master the 5XBET 1-Minute Color Prediction</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors cursor-pointer"
            aria-label="Close tutorial"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Carousel Quick Navigation Pills */}
        <div className="flex items-center gap-1.5 py-2.5 overflow-x-auto scrollbar-none border-b border-stone-200 shrink-0">
          {slides.map((s, idx) => {
            const isCurrent = currentSlide === idx;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleJumpTo(idx)}
                className={`flex-1 min-w-[55px] py-1.5 px-2 rounded-lg text-[10px] font-bold text-center transition-all cursor-pointer truncate ${
                  isCurrent
                    ? 'bg-rose-500 text-white shadow-xs border border-rose-600'
                    : 'bg-stone-50 text-stone-600 hover:text-stone-900 border border-stone-200'
                }`}
              >
                {idx + 1}. {s.id.toUpperCase()}
              </button>
            );
          })}
        </div>

        {/* Carousel Slide Content Body */}
        <div className="py-3 flex-1 overflow-y-auto space-y-3">
          {/* Slide Header */}
          <div className="space-y-0.5">
            <h4 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              {React.createElement(slides[currentSlide].icon, {
                className: `w-5 h-5 ${slides[currentSlide].color}`,
              })}
              {slides[currentSlide].title}
            </h4>
            <p className="text-xs text-stone-500 leading-relaxed font-medium">
              {slides[currentSlide].subtitle}
            </p>
          </div>

          {/* SLIDE 1: TIMING & 55s FREEZE POINT */}
          {currentSlide === 0 && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="p-3.5 rounded-2xl bg-[#FAF9F5] border border-stone-200 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-stone-800">Round Cycle Timeline:</span>
                  <span className="font-mono text-rose-600 font-extrabold">Total 60s</span>
                </div>

                {/* Progress bar diagram */}
                <div className="relative pt-1 pb-4">
                  <div className="h-4 rounded-full bg-stone-200 overflow-hidden flex border border-stone-300">
                    <div className="h-full bg-emerald-500 flex items-center justify-center text-[10px] font-black text-white" style={{ width: '91.6%' }}>
                      Open Betting (00:60 to 00:05)
                    </div>
                    <div className="h-full bg-rose-600 flex items-center justify-center text-[9px] font-black text-white animate-pulse" style={{ width: '8.4%' }}>
                      5s
                    </div>
                  </div>
                  <div className="flex justify-between text-[10px] text-stone-500 mt-1 font-mono font-medium">
                    <span>00:60 Start</span>
                    <span className="text-rose-600 font-bold">00:05 Freeze Point</span>
                    <span>00:00 Resolution</span>
                  </div>
                </div>

                {/* Simulated Countdown and Freeze Box */}
                <div
                  className={`p-3 rounded-xl border transition-all duration-300 ${
                    demoFreezeActive
                      ? 'bg-rose-50 border-rose-300 shadow-sm'
                      : 'bg-white border-stone-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <div className="text-[11px] font-bold uppercase text-stone-800">
                        {demoFreezeActive ? '⚠️ BETTING CLOSED (Freeze Active)' : 'Active Round Status'}
                      </div>
                      <div className="text-[10px] text-stone-500">
                        {demoFreezeActive
                          ? 'All betting inputs are locked. House Engine is resolving.'
                          : 'You can submit bets freely until 5 seconds remain.'}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={triggerFreezeDemo}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Test 5s Freeze
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-[11px] text-stone-700 space-y-1">
                <span className="font-bold text-amber-700">Pro Tip:</span>
                <p className="text-stone-600 leading-relaxed">
                  Always place and confirm your bets before the clock drops below <strong className="text-rose-600">00:05</strong>. Once the freeze warning triggers, no new bet slips can be placed!
                </p>
              </div>
            </div>
          )}

          {/* SLIDE 2: COLORS */}
          {currentSlide === 1 && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="p-3.5 rounded-2xl bg-[#FAF9F5] border border-stone-200 space-y-3">
                <div className="text-xs font-bold text-stone-700">
                  Tap a color to test winning numbers and payout multiplier:
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setTestColor('green');
                    }}
                    className={`py-2.5 px-2 rounded-xl text-center font-bold text-xs transition-all cursor-pointer border ${
                      testColor === 'green'
                        ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm ring-2 ring-emerald-400'
                        : 'bg-white text-emerald-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    Green (2x)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setTestColor('violet');
                    }}
                    className={`py-2.5 px-2 rounded-xl text-center font-bold text-xs transition-all cursor-pointer border ${
                      testColor === 'violet'
                        ? 'bg-purple-600 text-white border-purple-700 shadow-sm ring-2 ring-purple-400'
                        : 'bg-white text-purple-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    Violet (4.5x)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setTestColor('red');
                    }}
                    className={`py-2.5 px-2 rounded-xl text-center font-bold text-xs transition-all cursor-pointer border ${
                      testColor === 'red'
                        ? 'bg-rose-600 text-white border-rose-700 shadow-sm ring-2 ring-rose-400'
                        : 'bg-white text-rose-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    Red (2x)
                  </button>
                </div>

                {/* Interactive Dynamic Calculation Card */}
                <div className="p-3 rounded-xl bg-white border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-500 font-medium">Winning Outcome Numbers:</span>
                    <span className="font-mono font-bold text-stone-900">
                      {testColor === 'green' && '[ 1, 3, 7, 9 ]'}
                      {testColor === 'violet' && '[ 0, 5 ] (Rarest & Highest Payout)'}
                      {testColor === 'red' && '[ 2, 4, 6, 8 ]'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-500 font-medium">Multiplier Rate:</span>
                    <span className="font-mono font-bold text-emerald-600">
                      {testColor === 'violet' ? '4.5x Return' : '2.0x Return'}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
                    <span className="text-stone-700 font-bold">If you bet ₹100:</span>
                    <span className="font-mono font-black text-emerald-600 text-sm">
                      {testColor === 'violet' ? 'Payout = ₹450.00' : 'Payout = ₹200.00'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-200 text-[11px] text-purple-900">
                ⭐ <strong>Violet Special Rule:</strong> When 0 or 5 hits, Violet wins <span className="font-bold underline text-purple-800">4.5x</span>! 0 is half-red/violet, and 5 is half-green/violet.
              </div>
            </div>
          )}

          {/* SLIDE 3: BIG VS SMALL */}
          {currentSlide === 2 && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="p-3.5 rounded-2xl bg-[#FAF9F5] border border-stone-200 space-y-3">
                <div className="text-xs font-bold text-stone-700">
                  Select Big or Small to examine number range:
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setTestSize('big');
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      testSize === 'big'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white border-amber-600 shadow-sm ring-2 ring-amber-400'
                        : 'bg-white text-stone-700 border-stone-200'
                    }`}
                  >
                    <div className="text-sm font-black">Big (2x)</div>
                    <div className="text-[10px] text-amber-100 mt-0.5">Numbers 5, 6, 7, 8, 9</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setTestSize('small');
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      testSize === 'small'
                        ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white border-sky-600 shadow-sm ring-2 ring-sky-400'
                        : 'bg-white text-stone-700 border-stone-200'
                    }`}
                  >
                    <div className="text-sm font-black">Small (2x)</div>
                    <div className="text-[10px] text-sky-100 mt-0.5">Numbers 0, 1, 2, 3, 4</div>
                  </button>
                </div>

                {/* Ball visualizer */}
                <div className="p-3 rounded-xl bg-white border border-stone-200 space-y-2">
                  <div className="text-[11px] text-stone-600 font-bold">
                    Matching Balls for {testSize.toUpperCase()}:
                  </div>
                  <div className="flex items-center gap-2 justify-center py-1">
                    {(testSize === 'big' ? [5, 6, 7, 8, 9] : [0, 1, 2, 3, 4]).map((n) => (
                      <div
                        key={n}
                        className="w-9 h-9 rounded-full bg-stone-100 border-2 border-stone-300 flex items-center justify-center font-mono font-black text-stone-800 text-sm shadow-xs animate-bounce"
                      >
                        {n}
                      </div>
                    ))}
                  </div>
                  <div className="text-center text-xs text-stone-600 font-mono pt-1">
                    Each outcome in {testSize} pays <strong className="text-emerald-600 font-bold">2x</strong> total bet.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 4: SINGLE NUMBER TILES (0-9) */}
          {currentSlide === 3 && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="p-3.5 rounded-2xl bg-[#FAF9F5] border border-stone-200 space-y-3">
                <div className="flex items-center justify-between text-xs text-stone-700">
                  <span className="font-bold">Tap any ball to inspect 9x return:</span>
                  <span className="text-rose-600 font-mono font-extrabold">Multiplier: 9x</span>
                </div>

                {/* Number selector tiles */}
                <div className="grid grid-cols-5 gap-1.5">
                  {Array.from({ length: 10 }).map((_, n) => {
                    const isSelected = testNumber === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          sounds.playClick();
                          setTestNumber(n);
                        }}
                        className={`p-1.5 rounded-xl flex flex-col items-center justify-center border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-rose-50 border-rose-500 ring-2 ring-rose-400 shadow-xs'
                            : 'bg-white border-stone-200 hover:border-stone-300'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-full bg-stone-100 border border-stone-200 flex items-center justify-center font-mono font-bold text-stone-900 text-sm">
                          {n}
                        </div>
                        <span className="text-[9px] font-mono font-bold text-rose-600 mt-0.5">9x</span>
                      </button>
                    );
                  })}
                </div>

                {/* Calculation breakdown */}
                <div className="p-3 rounded-xl bg-white border border-stone-200 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-stone-500">Selected Number:</span>
                    <span className="font-mono font-bold text-stone-900">Ball #{testNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Payout Multiplier:</span>
                    <span className="font-mono font-bold text-rose-600">9x (Highest in game)</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-stone-100">
                    <span className="text-stone-700 font-bold">Bet ₹100 Result:</span>
                    <span className="font-mono font-black text-emerald-600 text-sm">
                      ₹900.00 Net Return
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 5: BET SLIP & MULTIPLIERS */}
          {currentSlide === 4 && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="p-3.5 rounded-2xl bg-[#FAF9F5] border border-stone-200 space-y-3">
                <div className="text-xs font-bold text-stone-700">
                  Interactive Bet Slip Calculator Preview:
                </div>

                {/* Quick Base Amount Chips */}
                <div>
                  <span className="text-[10px] text-stone-500 mb-1 block font-bold">Contract Base Money:</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[10, 100, 1000, 5000].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          sounds.playClick();
                          setTestBetAmount(val);
                        }}
                        className={`py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                          testBetAmount === val
                            ? 'bg-rose-500 text-white border border-rose-600'
                            : 'bg-white text-stone-700 border border-stone-200'
                        }`}
                      >
                        ₹{val}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Multipliers */}
                <div>
                  <span className="text-[10px] text-stone-500 mb-1 block font-bold">Quick Multipliers:</span>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[1, 5, 10, 20, 50].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          sounds.playClick();
                          setTestMultiplier(m);
                        }}
                        className={`py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                          testMultiplier === m
                            ? 'bg-amber-400 text-amber-950 border border-amber-500'
                            : 'bg-white text-stone-600 border border-stone-200'
                        }`}
                      >
                        X{m}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live total output */}
                <div className="p-3 rounded-xl bg-white border border-stone-200 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-stone-500 font-bold">Total Bet Placed</div>
                    <div className="text-base font-mono font-black text-stone-900">
                      ₹{(testBetAmount * testMultiplier).toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-stone-500 font-bold">Potential Return (2x)</div>
                    <div className="text-base font-mono font-black text-emerald-600">
                      ₹{(testBetAmount * testMultiplier * 2).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 6: RISK MINIMIZATION ENGINE (HOUSE EDGE) */}
          {currentSlide === 5 && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-2.5">
                <div className="flex items-center gap-2 text-rose-700 font-extrabold text-sm">
                  <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
                  House Risk Minimization Algorithm
                </div>
                <p className="text-stone-700 leading-relaxed text-xs">
                  At the 55-second freeze, all participant bets across single numbers, colors, and sizes are aggregated into an liability matrix.
                </p>

                <div className="p-3 rounded-xl bg-white border border-stone-200 space-y-2 text-xs">
                  <div className="font-bold text-stone-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    10-Outcome Liability Audit
                  </div>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    The engine calculates the house payout liability for every number from 0 to 9, then selects the outcome that produces the minimum payout liability.
                  </p>
                  <div className="text-[11px] font-mono text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-200">
                    💡 You can view the live candidate breakdown anytime under the "Risk Engine" tab on the main dashboard!
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
                <span className="text-stone-600 font-medium">Ready to test your strategy?</span>
                <span className="text-emerald-700 font-bold font-mono">₹100 Starting Balance Active</span>
              </div>
            </div>
          )}
        </div>

        {/* Carousel Bottom Controls & Pagination */}
        <div className="pt-3 border-t border-slate-200 dark:border-[#1c406d] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            disabled={currentSlide === 0}
            onClick={handlePrev}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-[#15325b] dark:hover:bg-[#1c406d] dark:text-slate-300 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed border border-slate-200 dark:border-[#1c406d]"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          {/* Dots Indicator */}
          <div className="flex items-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleJumpTo(idx)}
                aria-label={`Jump to slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  currentSlide === idx ? 'w-6 bg-[#0099ff]' : 'w-2 bg-slate-300 dark:bg-[#15325b] hover:bg-slate-400 dark:hover:bg-[#1c406d]'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="px-4 py-2 rounded-xl bg-[#8bc53f] hover:bg-[#7cb337] text-slate-950 font-black text-xs shadow-md hover:shadow-lg flex items-center gap-1 transition-all cursor-pointer"
          >
            {currentSlide < slides.length - 1 ? (
              <>
                Next
                <ChevronRight className="w-4 h-4" />
              </>
            ) : (
              'Start Betting'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
