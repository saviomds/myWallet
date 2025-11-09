window.addEventListener("DOMContentLoaded", async () => {
  const res = await fetch("/api/dashboard");
  if (!res.ok) {
    window.location.href = "login.html";
    return;
  }

  const data = await res.json();
  document.getElementById("userName").textContent = data.user.name;
  document.getElementById(
    "balance"
  ).textContent = `MUR${data.user.balance.toLocaleString()}`;

  const list = document.getElementById("transactionsList");
  data.transactions.forEach((t) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${t.title}</span><span>${
      t.amount < 0 ? "-" : ""
    }MUR${Math.abs(t.amount)}</span>`;
    list.appendChild(li);
  });
});
