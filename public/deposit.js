const userId = 1;
const depositForm = document.getElementById("depositForm");
const currentBalance = document.getElementById("currentBalance");

async function loadBalance() {
  const res = await fetch(`/api/balance/${userId}`);
  const data = await res.json();
  currentBalance.textContent = `MUR${data.balance.toLocaleString()}`;
}

depositForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const amount = parseFloat(document.getElementById("amount").value);
  const title = document.getElementById("title").value.trim();
  const status = document.getElementById("status").value.trim();

  if (isNaN(amount) || amount <= 0) return alert("Enter valid amount");
  if (!title) return alert("Enter a title");
  if (!status) return alert("Enter a status");

  const res = await fetch(`/api/deposit/${userId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount, title, status }),
  });

  const data = await res.json();
  if (res.ok) {
    currentBalance.textContent = `MUR${data.balance.toLocaleString()}`;
    depositForm.reset();
    alert("Deposit successful!");
  } else {
    alert(data.error || "Deposit failed");
  }
});

// Load initial balance
loadBalance();
