const express = require("express");
const axios = require("axios");
const fs = require("fs");

const app = express();
app.use(express.json());

const products = JSON.parse(fs.readFileSync("products.json"));
const TOKEN = "YOUR_WHATSAPP_API_TOKEN";
const PHONE_ID = "YOUR_WHATSAPP_PHONE_NUMBER_ID";

function findProduct(name) {
  return products.find(
    p => p.name.toLowerCase().includes(name.toLowerCase())
  );
}

app.post("/webhook", async (req, res) => {
  try {
    const msg = req.body.entry[0].changes[0].value.messages[0];
    const from = msg.from;
    const text = msg.text.body;

    if (text.toLowerCase() === "menu") {
      const menu = products.map(p => `${p.name} - ₹${p.price}`).join("\n");
      await sendMessage(from, `🛒 Product Menu:\n\n${menu}`);
      return res.sendStatus(200);
    }

    if (text.toLowerCase().startsWith("order")) {
      const itemName = text.split(":")[1].split("x")[0].trim();
      const qty = parseInt(text.split("x")[1]);

      const product = findProduct(itemName);
      const total = product.price * qty;

      await sendMessage(from, 
        `Order Confirmed!\n\nItem: ${product.name}\nQty: ${qty}\nTotal: ₹${total}`
      );

      // Notify owner
      await sendMessage("OWNER_NUMBER", 
        `New Order:\n${product.name} x ${qty}\nTotal: ₹${total}`
      );
    }

    res.sendStatus(200);
  } catch (e) {
    console.log(e);
    res.sendStatus(200);
  }
});

async function sendMessage(to, message) {
  await axios.post(
    `https://graph.facebook.com/v19.0/${PHONE_ID}/messages`,
    {
      messaging_product: "whatsapp",
      to: to,
      text: { body: message },
    },
    {
      headers: { Authorization: `Bearer ${TOKEN}` },
    }
  );
}

app.listen(3000, () => console.log("Bot Running"));
