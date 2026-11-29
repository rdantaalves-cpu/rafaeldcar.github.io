const friendButton = document.querySelector("#friend-button");
const clanButton = document.querySelector("#clan-button");
const clanPanel = document.querySelector("#clan-panel");

friendButton.addEventListener("click", () => {
  const pedidoEnviado = friendButton.getAttribute("aria-pressed") !== "true";

  friendButton.setAttribute("aria-pressed", String(pedidoEnviado));
  friendButton.classList.toggle("is-sent", pedidoEnviado);
  friendButton.textContent = pedidoEnviado ? "Pedido Enviado!" : "Adicionar Amigo";
});

clanButton.addEventListener("click", () => {
  const mostrarClan = clanButton.getAttribute("aria-expanded") !== "true";

  clanButton.setAttribute("aria-expanded", String(mostrarClan));
  clanPanel.hidden = !mostrarClan;
  clanButton.textContent = mostrarClan ? "Ocultar Clã" : "Ver Clã";
});
