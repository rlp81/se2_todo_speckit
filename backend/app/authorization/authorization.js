import db from "../models/index.js";
import logger from "../config/logger.js";

const { Op } = db.Sequelize;

export const authenticate = async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";

  if (!token) {
    return res.status(401).send({ message: "Unauthorized!" });
  }

  try {
    const session = await db.session.findOne({
      where: {
        token,
        expirationDate: { [Op.gte]: new Date() },
      },
      include: [{ model: db.user }],
    });

    if (!session?.user) {
      return res.status(401).send({ message: "Unauthorized!" });
    }

    req.user = {
      id: session.user.id,
      role: session.user.role,
      organizationId: null,
    };

    return next();
  } catch (err) {
    logger.error(`Authentication failed: ${err.message}`);
    return res.status(401).send({ message: "Unauthorized!" });
  }
};

export const getAccessibleListOrNull = async (req, listId) => {
  const id = parseInt(listId, 10);

  if (Number.isNaN(id)) {
    return null;
  }

  const row = await db.list.findOne({
    where: { id, userId: req.user.id },
  });

  return row ?? null;
};

export const getAccessibleTodoOrNull = async (req, todoId) => {
  const id = parseInt(todoId, 10);

  if (Number.isNaN(id)) {
    return null;
  }

  const row = await db.todo.findOne({
    where: { id, userId: req.user.id },
  });

  return row ?? null;
};

export const getAccessibleUserOrNull = async (req, userId) => {
  const id = parseInt(userId, 10);

  if (Number.isNaN(id) || id !== req.user.id) {
    return null;
  }

  const row = await db.user.findByPk(id);
  return row ?? null;
};

export const requireAdmin = (req, res, next) => {
  if (req.user?.role === "admin" || req.user?.role === "superadmin") {
    return next();
  }

  return res.status(403).send({ message: "Require Admin Role!" });
};

export const requireSuperAdmin = (req, res, next) => {
  if (req.user?.role === "superadmin") {
    return next();
  }

  return res.status(403).send({ message: "Require Super Admin Role!" });
};
