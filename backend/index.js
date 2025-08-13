const port = 4000;
const express = require("express");
const app = express();
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const cors = require("cors");

// Middleware
app.use(express.json()); // To parse JSON bodies
app.use(cors()); // To allow cross-origin requests

// --- Database Connection with MongoDB ---
mongoose
  .connect(
    "mongodb+srv://hmk469:yP1wrx9KR6XjbQ4A@cluster0.derxc4x.mongodb.net/e-commerce"
  )
  .then(() => console.log("MongoDB connected successfully."))
  .catch((error) => console.error("MongoDB connection failed:", error));

// --- Import Models ---
const Product = require("./models/Product");
const User = require("./models/User");

// --- API Creation ---
app.get("/", (req, res) => {
  res.send("Express App is Running");
});

// --- Image Storage Engine (Multer) ---
const storage = multer.diskStorage({
  destination: "./upload/images",
  filename: (req, file, cb) => {
    return cb(
      null,
      `${file.fieldname}_${Date.now()}${path.extname(file.originalname)}`
    );
  },
});
const upload = multer({ storage: storage });

// Create an endpoint for image uploads
app.use("/images", express.static("upload/images"));
app.post("/upload", upload.single("product"), (req, res) => {
  res.json({
    success: 1,
    image_url: `http://localhost:${port}/images/${req.file.filename}`,
  });
});

// --- Product Related APIs ---

// API for adding a new product
app.post("/addproduct", async (req, res) => {
  let products = await Product.find({});
  let id = products.length > 0 ? products.slice(-1)[0].id + 1 : 1;

  const product = new Product({
    id: id,
    name: req.body.name,
    image: req.body.image,
    category: req.body.category,
    new_price: req.body.new_price,
    old_price: req.body.old_price,
  });

  await product.save();
  console.log("Product Saved");
  res.json({ success: true, name: req.body.name });
});

app.get("/newcollections", async (req, res) => {
  // 1. Find all products from the database
  let products = await Product.find({});

  // 2. Get the last 8 products from the array
  let newcollection = products.slice(-8);

  console.log("New Collection Fetched");
  // 3. Send the new collection array as the response
  res.send(newcollection);
});

app.get("/popularinwomen", async (req, res) => {
  // 1. Find products in the 'women' category
  let products = await Product.find({ category: "women" });

  // 2. Get the first 4 items from the result
  let popular_in_women = products.slice(0, 4);

  console.log("Popular in Women Fetched");
  // 3. Send the popular items array as the response
  res.send(popular_in_women);
});

// API for removing a product
app.post("/removeproduct", async (req, res) => {
  await Product.findOneAndDelete({ id: req.body.id });
  console.log("Product Removed");
  res.json({ success: true, name: req.body.name });
});

// API to get all products
app.get("/allproducts", async (req, res) => {
  let products = await Product.find({});
  res.send(products);
});

// --- User Authentication and Data APIs ---

// API for user signup
app.post("/signup", async (req, res) => {
  let check = await User.findOne({ email: req.body.email });
  if (check) {
    return res
      .status(400)
      .json({
        success: false,
        errors: "Existing user found with the same email address.",
      });
  }

  let cart = {};
  for (let i = 0; i < 300; i++) {
    cart[i] = 0;
  }

  const user = new User({
    name: req.body.name,
    email: req.body.email,
    password: req.body.password,
    cartData: cart,
  });

  await user.save();

  const data = { user: { id: user.id } };
  const token = jwt.sign(data, "secret_ecom"); // Your JWT secret key
  res.json({ success: true, token });
});

// API for user login
app.post("/login", async (req, res) => {
  let user = await User.findOne({ email: req.body.email });
  if (user) {
    if (req.body.password === user.password) {
      const data = { user: { id: user.id } };
      const token = jwt.sign(data, "secret_ecom");
      res.json({ success: true, token });
    } else {
      res.status(400).json({ success: false, errors: "Wrong Password." });
    }
  } else {
    res.status(400).json({ success: false, errors: "Wrong Email Address." });
  }
});

// --- Middleware to fetch user from JWT ---
const fetchUser = (req, res, next) => {
  const token = req.header("auth-token");
  if (!token) {
    return res
      .status(401)
      .send({ errors: "Please authenticate using a valid token." });
  }
  try {
    const data = jwt.verify(token, "secret_ecom");
    req.user = data.user;
    next();
  } catch (error) {
    res.status(401).send({ errors: "Invalid token." });
  }
};

// --- Protected Cart APIs ---

// API to add an item to the cart
app.post("/addtocart", fetchUser, async (req, res) => {
  let userData = await User.findOne({ _id: req.user.id });
  userData.cartData[req.body.itemId] += 1;
  await User.findOneAndUpdate(
    { _id: req.user.id },
    { cartData: userData.cartData }
  );
  res.json({ success: true, message: "Added to cart" });
});

// API to remove an item from the cart
app.post("/removefromcart", fetchUser, async (req, res) => {
  let userData = await User.findOne({ _id: req.user.id });
  if (userData.cartData[req.body.itemId] > 0) {
    userData.cartData[req.body.itemId] -= 1;
  }
  await User.findOneAndUpdate(
    { _id: req.user.id },
    { cartData: userData.cartData }
  );
  res.json({ success: true, message: "Removed from cart" });
});

// API to get the user's current cart data
app.post("/getcart", fetchUser, async (req, res) => {
  let userData = await User.findOne({ _id: req.user.id });
  res.json(userData.cartData);
});

// --- Server Listener ---
app.listen(port, (error) => {
  if (!error) {
    console.log("Server Running on Port " + port);
  } else {
    console.log("Error starting server: " + error);
  }
});
