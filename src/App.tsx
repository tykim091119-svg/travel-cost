import { useEffect, useState } from "react";
import "./App.css";

type Currency = "USD" | "JPY" | "EUR";
type Expense = {
  id: number;
  name: string;
  amount: number;
  currency: Currency;
  krw: number;
};

const CURRENCIES: Currency[] = ["USD", "JPY", "EUR"];
const STORAGE_KEY = "travel-cost-expenses";

function loadExpenses(): Expense[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Expense[]) : [];
  } catch {
    return [];
  }
}

function App() {
  const [rates, setRates] = useState<Record<Currency, number> | null>(null);
  const [rateError, setRateError] = useState(false);
  const [expenses, setExpenses] = useState<Expense[]>(loadExpenses);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadRates() {
      try {
        const result = {} as Record<Currency, number>;
        for (const c of CURRENCIES) {
          const res = await fetch(
            `https://api.frankfurter.dev/v1/latest?from=${c}&to=KRW`
          );
          if (!res.ok) throw new Error("요청 실패");
          const json = await res.json();
          result[c] = json.rates.KRW;
        }
        setRates(result);
      } catch {
        setRateError(true);
      }
    }
    loadRates();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    } catch {
      // 저장 실패 시 무시
    }
  }, [expenses]);

  function addExpense() {
    const value = Number(amount);
    if (!name.trim()) return setMessage("항목명을 입력해 주세요.");
    if (!amount || Number.isNaN(value) || value <= 0)
      return setMessage("금액은 0보다 큰 숫자로 입력해 주세요.");
    if (!rates) return setMessage("환율을 불러온 뒤에 추가할 수 있어요.");
    setExpenses([
      ...expenses,
      {
        id: Date.now(),
        name: name.trim(),
        amount: value,
        currency,
        krw: Math.round(value * rates[currency]),
      },
    ]);
    setName("");
    setAmount("");
    setMessage("");
  }

  const total = expenses.reduce((sum, e) => sum + e.krw, 0);
  const won = (n: number) => n.toLocaleString("ko-KR");

  return (
    <main className="app">
      <h1>✈️ 여행 경비 계산기</h1>

      <section className="card">
        <h2>오늘의 환율</h2>
        {rateError ? (
          <p className="error">환율 정보를 불러올 수 없습니다</p>
        ) : !rates ? (
          <p>환율 불러오는 중...</p>
        ) : (
          <ul className="rates">
            {CURRENCIES.map((c) => (
              <li key={c}>
                1 {c} = {rates[c].toLocaleString("ko-KR", { maximumFractionDigits: 2 })} KRW
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2>지출 추가</h2>
        <div className="form">
          <input
            placeholder="항목명 (예: 점심)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            placeholder="금액"
            type="number"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as Currency)}
          >
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <button onClick={addExpense}>추가</button>
        </div>
        {message && <p className="error">{message}</p>}
      </section>

      <section className="card">
        <h2>지출 목록</h2>
        {expenses.length === 0 ? (
          <p className="empty">아직 입력한 지출이 없어요.</p>
        ) : (
          <ul className="list">
            {expenses.map((e) => (
              <li key={e.id}>
                <div>
                  <strong>{e.name}</strong>
                  <span>
                    {e.amount.toLocaleString("ko-KR")} {e.currency}
                  </span>
                </div>
                <div className="right">
                  <b>{won(e.krw)}원</b>
                  <button
                    className="del"
                    onClick={() => setExpenses(expenses.filter((x) => x.id !== e.id))}
                  >
                    삭제
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="total">총 경비: {won(total)}원</p>
      </section>
    </main>
  );
}

export default App;
