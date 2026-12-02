import bcrypt from "bcryptjs";
import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleUserOrNull } from "../authorization/authorization.js";

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const { Op } = db.Sequelize;
const exports = {};

function trimmed(value) {
  return typeof value === "string" ? value.trim() : "";
}

function parseId(value) {
  const id = parseInt(value, 10);
  return Number.isNaN(id) ? null : id;
}

exports.findOne = async (req, res) => {
  const userId = parseId(req.params.id);

  if (userId === null) {
    return res.status(400).send({ message: "User id must be a number." });
  }

  try {
    const user = await getAccessibleUserOrNull(req, userId);

    if (!user) {
      return res.status(404).send({ message: `User with id=${userId} not found.` });
    }

    return res.send(user);
  } catch (err) {
    logger.error(`Profile fetch failed: ${err.message}`);
    return res.status(500).send({ message: "Could not load profile." });
  }
};

exports.update = async (req, res) => {
  const userId = parseId(req.params.id);

  if (userId === null) {
    return res.status(400).send({ message: "User id must be a number." });
  }

  const fName = trimmed(req.body?.fName);
  const lName = trimmed(req.body?.lName);
  const email = trimmed(req.body?.email);
  const username = trimmed(req.body?.username).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (password && password.length < 8) {
    return res.status(400).send({ message: "Password must be at least 8 characters." });
  }

  if (!fName) {
    return res.status(400).send({ message: "First name is required." });
  }

  if (!lName) {
    return res.status(400).send({ message: "Last name is required." });
  }

  if (!email) {
    return res.status(400).send({ message: "Email is required." });
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).send({ message: "Enter a valid email address." });
  }

  if (!username) {
    return res.status(400).send({ message: "Username is required." });
  }

  try {
    const user = await getAccessibleUserOrNull(req, userId);

    if (!user) {
      return res.status(404).send({ message: `User with id=${userId} not found.` });
    }

    const usernameTaken = await db.user.findOne({
      where: { username, id: { [Op.ne]: user.id } },
    });

    if (usernameTaken) {
      return res.status(400).send({ message: "Username is already taken." });
    }

    const emailTaken = await db.user.findOne({
      where: { email, id: { [Op.ne]: user.id } },
    });

    if (emailTaken) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    const values = { fName, lName, email, username };

    if (password) {
      values.password = await bcrypt.hash(password, SALT_ROUNDS);
    }

    await user.update(values);
    const fresh = await db.user.findByPk(user.id);
    return res.send(fresh);
  } catch (err) {
    logger.error(`Profile update failed: ${err.message}`);
    return res.status(500).send({ message: "Could not update profile." });
  }
};

export default exports;
