import {
  getReports,
  resolveReportAction,
} from "./moderation.service.js";

/**
 * GET /api/admin/moderation
 */
export const listReports = async (req, res, next) => {
  try {
    const { status, targetType, page, limit } = req.query;
    const result = await getReports({ status, targetType, page, limit });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/admin/moderation/:reportId
 */
export const moderateReport = async (req, res, next) => {
  try {
    const { reportId } = req.params;
    const { action, adminNote } = req.body || {};

    const report = await resolveReportAction({
      reportId,
      action,
      adminNote,
      currentAdminId: req.user._id,
    });

    const messages = {
      dismiss: "Report dismissed.",
      delete_content: "Reported content deleted and report resolved.",
      suspend_user: "Reported user suspended and report resolved.",
    };

    res.status(200).json({
      message: messages[action],
      report,
    });
  } catch (error) {
    next(error);
  }
};
