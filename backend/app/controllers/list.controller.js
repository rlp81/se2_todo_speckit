import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleListOrNull } from "../authorization/authorization.js";

const exports = {};

function trimmed(value) {
  return typeof value === "string" ? value.trim() : "";
}

function parseListId(value) {
  const id = parseInt(value, 10);
  return Number.isNaN(id) ? null : id;
}

function validateName(name) {
  if (!name) {
    return "List name is required.";
  }

  if (name.length > 100) {
    return "List name must be 100 characters or fewer.";
  }

  return "";
}

exports.findAll = async (req, res) => {
  try {
    const lists = await db.list.findAll({
      where: { userId: req.user.id },
      order: [["name", "ASC"]],
    });
    return res.send(lists);
  } catch (err) {
    logger.error(`List fetch failed: ${err.message}`);
    return res.status(500).send({ message: "Could not load lists." });
  }
};

exports.create = async (req, res) => {
  const name = trimmed(req.body?.name);
  const message = validateName(name);

  if (message) {
    return res.status(400).send({ message });
  }

  try {
    const list = await db.list.create({
      name,
      userId: req.user.id,
    });
    return res.status(201).send(list);
  } catch (err) {
    logger.error(`List create failed: ${err.message}`);
    return res.status(500).send({ message: "Could not create list." });
  }
};

exports.update = async (req, res) => {
  const listId = parseListId(req.params.listId);

  if (listId === null) {
    return res.status(400).send({ message: "List id must be a number." });
  }

  const name = trimmed(req.body?.name);
  const message = validateName(name);

  if (message) {
    return res.status(400).send({ message });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);

    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    list.name = name;
    await list.save();
    return res.send(list);
  } catch (err) {
    logger.error(`List update failed: ${err.message}`);
    return res.status(500).send({ message: "Could not update list." });
  }
};

exports.remove = async (req, res) => {
  const listId = parseListId(req.params.listId);

  if (listId === null) {
    return res.status(400).send({ message: "List id must be a number." });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);

    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    const payload = list.toJSON();
    await list.destroy();
    return res.send(payload);
  } catch (err) {
    logger.error(`List delete failed: ${err.message}`);
    return res.status(500).send({ message: "Could not delete list." });
  }
};

export default exports;
