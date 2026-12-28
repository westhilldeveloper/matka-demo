'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

// ---------- Types ----------
type Bet = { id: string; number: string; amount: number };
type Result = { time: string; andar: number; bahar: number; jodi: number };

// ---------- Config ----------
const DRAW_INTERVAL = 30; // seconds per round in demo
const BET_AMOUNTS = [2, 5, 10, 20, 50, 100, 200, 500];

export default function MatkaDemo() {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bets, setBets] = useState<Bet[]>([]);
  const [amount, setAmount] = useState<number>(10);
  const [balance, setBalance] = useState<number>(1000);
  const [timeLeft, setTimeLeft] = useState<number>(DRAW_INTERVAL);
  const [phase, setPhase] = useState<'betting' | 'drawing' | 'result'>('betting');
  const [wheelAngle, setWheelAngle] = useState<number>(0);
  const [currentDraw, setCurrentDraw] = useState<{ andar: number; bahar: number; jodi: number } | null>(null);
  const [history, setHistory] = useState<Result[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // ---------- Helpers ----------
  const pad = (n: number) => n.toString().padStart(2, '0');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const toggleNumber = (num: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(num) ? next.delete(num) : next.add(num);
      return next;
    });
  };

  const toggleRow = (rowIndex: number) => {
    const rowNums = Array.from({ length: 10 }, (_, i) => pad(rowIndex * 10 + i));
    const allSelected = rowNums.every((n) => selected.has(n));
    setSelected((prev) => {
      const next = new Set(prev);
      rowNums.forEach((n) => (allSelected ? next.delete(n) : next.add(n)));
      return next;
    });
  };

  const toggleColumn = (colIndex: number) => {
    const colNums = Array.from({ length: 10 }, (_, i) => pad(i * 10 + colIndex));
    const allSelected = colNums.every((n) => selected.has(n));
    setSelected((prev) => {
      const next = new Set(prev);
      colNums.forEach((n) => (allSelected ? next.delete(n) : next.add(n)));
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === 100) setSelected(new Set());
    else setSelected(new Set(Array.from({ length: 100 }, (_, i) => pad(i))));
  };

  // ---------- Bet placement ----------
  const placeBets = () => {
    if (selected.size === 0) return showToast('Select at least one number');
    const totalCost = selected.size * amount;
    if (totalCost > balance) return showToast('Insufficient balance');

    const newBets: Bet[] = Array.from(selected).map((num) => ({
      id: `${Date.now()}-${num}`,
      number: num,
      amount,
    }));

    setBets((prev) => [...prev, ...newBets]);
    setBalance((prev) => prev - totalCost);
    setSelected(new Set());
    showToast(`Placed ${newBets.length} bets for ₹${totalCost}`);
  };

  // ---------- Game loop ----------
  const runDraw = useCallback(() => {
    setPhase('drawing');
    // Simulate a fair draw (crypto-safe RNG on real server)
    const andar = Math.floor(Math.random() * 10);
    const bahar = Math.floor(Math.random() * 10);
    const jodi = andar * 10 + bahar;
    setCurrentDraw({ andar, bahar, jodi });

    // Spin wheel to the jodi
    const targetAngle = 360 * 5 + (jodi * 3.6); // 5 full spins + position
    setWheelAngle(targetAngle);

    setTimeout(() => {
      // Settlement
      let winnings = 0;
      bets.forEach((bet) => {
        const betNum = parseInt(bet.number, 10);
        // Demo rule: exact Jodi match pays 90x
        if (betNum === jodi) winnings += bet.amount * 90;
        // Andar match (last digit of bet)
        else if (betNum % 10 === andar) winnings += bet.amount * 9;
        // Bahar match (first digit of bet)
        else if (Math.floor(betNum / 10) === bahar) winnings += bet.amount * 9;
      });

      if (winnings > 0) {
        setBalance((prev) => prev + winnings);
        showToast(`You won ₹${winnings}!`);
      }

      setHistory((prev) => [
        { time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }), andar, bahar, jodi },
        ...prev.slice(0, 4),
      ]);

      setBets([]);
      setPhase('betting');
      setTimeLeft(DRAW_INTERVAL);
    }, 4000); // 4s spin animation
  }, [bets]);

  useEffect(() => {
    if (phase !== 'betting') return;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          runDraw();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [phase, runDraw]);

  // ---------- Render ----------
  return (
    <div className="min-h-screen bg-[#f5e6d3] p-2 font-sans select-none">
      {/* Header */}
      <div className="bg-black text-white flex justify-between items-center px-4 py-2 rounded-t-lg text-sm">
        <div className="flex gap-2 items-center">
          <button className="bg-red-600 px-3 py-1 rounded">Double Chance</button>
          <input placeholder="Enter Ticket" className="bg-white text-black px-2 py-1 rounded text-xs w-40" />
          <button className="bg-black border border-red-500 text-red-500 px-3 py-1 rounded">CLAIM</button>
        </div>
        <div className="flex gap-4 items-center">
          <span>Welcome, pb113</span>
          <span className="text-yellow-400 font-bold">POINTS BALANCE {balance.toLocaleString()}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2 mt-2">
        {/* Left: Number Grid */}
        <div className="lg:col-span-2 bg-white p-2 rounded border-2 border-red-800">
          <div className="grid grid-cols-11 gap-1 text-center text-[10px] font-bold">
            {/* Header row */}
            <div className="bg-green-500 text-white p-1">ALL</div>
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="bg-green-500 text-white p-1">{pad(i)}</div>
            ))}

            {/* Rows */}
            {Array.from({ length: 10 }, (_, row) => (
              <div key={row} className="contents">
                <button onClick={() => toggleRow(row)} className="bg-green-500 text-white p-1 text-[9px]">
                  ALL
                </button>
                {Array.from({ length: 10 }, (_, col) => {
                  const num = pad(row * 10 + col);
                  const isSelected = selected.has(num);
                  return (
                    <button
                      key={num}
                      onClick={() => toggleNumber(num)}
                      className={`p-2 border rounded transition-all text-xs font-semibold ${
                        isSelected
                          ? 'bg-yellow-400 border-red-600 scale-105 shadow-md'
                          : 'bg-[#e8f4ea] border-gray-300 hover:bg-yellow-100'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            ))}

            {/* Footer ALL row */}
            <div className="bg-green-500 text-white p-1">ALL</div>
            {Array.from({ length: 10 }, (_, i) => (
              <button key={i} onClick={() => toggleColumn(i)} className="bg-green-500 text-white p-1 text-[9px]">
                ALL
              </button>
            ))}
          </div>

          {/* Bet amounts */}
          <div className="flex flex-wrap gap-1 mt-3 justify-center">
            {BET_AMOUNTS.map((a) => (
              <button
                key={a}
                onClick={() => setAmount(a)}
                className={`px-3 py-1 rounded text-xs font-bold border-2 ${
                  amount === a ? 'bg-red-600 text-white border-red-800' : 'bg-white border-gray-400'
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Wheel + Info */}
        <div className="bg-[#fde8d0] p-3 rounded border-2 border-red-800 flex flex-col items-center">
          <div className="w-full text-xs font-bold mb-1 flex justify-between">
            <span>Draw Time: 05:10 PM</span>
            <span className="text-red-600">Seconds Left: {pad(timeLeft)}</span>
          </div>

          {/* Wheel */}
          <div className="relative w-64 h-64 my-2">
            <div
              className="absolute inset-0 rounded-full border-8 border-yellow-700 bg-gradient-to-br from-yellow-200 to-yellow-500 shadow-2xl transition-transform duration-[4000ms] ease-out"
              style={{ transform: `rotate(${wheelAngle}deg)` }}
            >
              {/* Wheel segments (simplified) */}
              <div className="absolute inset-4 rounded-full bg-blue-500 flex items-center justify-center">
                <div className="w-32 h-32 rounded-full bg-red-700 border-4 border-yellow-400 flex items-center justify-center text-white text-3xl font-extrabold">
                  {currentDraw ? pad(currentDraw.jodi) : '--'}
                </div>
              </div>
              {/* Tick marks */}
              {Array.from({ length: 10 }, (_, i) => (
                <div
                  key={i}
                  className="absolute w-full h-full text-center text-xs font-bold"
                  style={{ transform: `rotate(${i * 36}deg)` }}
                >
                  <span className="inline-block mt-1 text-white">{i}</span>
                </div>
              ))}
            </div>
            {/* Pointer */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -mt-2 w-0 h-0 border-l-8 border-r-8 border-t-[20px] border-l-transparent border-r-transparent border-t-red-600 z-10" />
          </div>

          {/* History */}
          <div className="w-full text-xs mt-2 bg-white rounded p-1">
            <div className="grid grid-cols-4 bg-green-600 text-white font-bold text-center">
              <div>TIME</div><div>ANDAR</div><div>BAHAR</div><div>JODI</div>
            </div>
            {history.length === 0 && <div className="text-center py-2 text-gray-500">No draws yet</div>}
            {history.map((h, i) => (
              <div key={i} className="grid grid-cols-4 text-center border-b py-1">
                <div>{h.time}</div>
                <div className="text-green-700 font-bold">{h.andar}</div>
                <div className="text-red-700 font-bold">{h.bahar}</div>
                <div className="text-blue-700 font-bold">{pad(h.jodi)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="mt-2 bg-black text-white flex justify-between items-center px-4 py-2 rounded-b-lg text-sm">
        <div className="flex gap-2">
          <button onClick={toggleAll} className="bg-gray-700 px-3 py-1 rounded">ALL</button>
          <button onClick={placeBets} className="bg-green-600 px-4 py-1 rounded font-bold">PLAY</button>
          <span>Bets: {bets.length}</span>
        </div>
        <div className="flex gap-4">
          <span>Selected: {selected.size}</span>
          <span className="text-yellow-400">Cost: ₹{selected.size * amount}</span>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-black text-white px-6 py-3 rounded-lg shadow-xl z-50">
          {toast}
        </div>
      )}
    </div>
  );
}