import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { Box, Button } from "@mui/material";
import { FiChevronLeft } from "react-icons/fi";
import axios from "axios";
import BASE_URL from "../../config/api.js";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { useToast } from "../../contexts/ToastContext.jsx";
import { appText } from "../../i18n/appText.js";
import { hasRole, HR_VIEW_ROLES } from "../../utils/roles.js";
import ApplicantHeader from "./components/ApplicantHeader.jsx";
import ApplicantQuickInfo from "./components/ApplicantQuickInfo.jsx";
import ApplicantCoverLetter from "./components/ApplicantCoverLetter.jsx";
import ApplicantCvSection from "./components/ApplicantCvSection.jsx";
import ApplicantNotesSection from "./components/ApplicantNotesSection.jsx";
import "../JobsPage/JobsPage.css";

const ApplicantDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { language } = useAppPreferences();
  const { showError, showSuccess } = useToast();
  const userRoles = useSelector((s) => s.user?.user?.roles || []);
  const canEdit = hasRole(userRoles, HR_VIEW_ROLES);

  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].jobs;

  const [applicant, setApplicant] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchApplicant = async () => {
    try {
      const r = await axios.get(`${BASE_URL}/jobs/applicants/${id}`, { withCredentials: true });
      setApplicant(r.data.data);
    } catch (err) {
      showError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchApplicant(); }, [id]);

  const patch = async (body, successMsg, failMsg) => {
    try {
      const r = await axios.patch(`${BASE_URL}/jobs/applicants/${id}`, body, { withCredentials: true });
      setApplicant(r.data.data);
      showSuccess(successMsg);
    } catch (err) {
      showError(err.response?.data?.message || failMsg);
    }
  };

  const handleStage = async (stage) => {
    try {
      await axios.patch(`${BASE_URL}/jobs/applicants/${id}/stage`, { stage }, { withCredentials: true });
      setApplicant((a) => ({ ...a, stage }));
      showSuccess(copy.updateStatusSuccess || "Stage updated");
    } catch (err) {
      showError(err.response?.data?.message || err.message);
    }
  };

  const handleUploadCv = async (file) => {
    const fd = new FormData();
    fd.append("cv", file);
    try {
      const r = await axios.post(`${BASE_URL}/jobs/applicants/${id}/cv`, fd, { withCredentials: true });
      setApplicant(r.data.data);
      showSuccess(copy.cvUploadSuccess);
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      if (msg === "UNSUPPORTED_FILE_TYPE" || (err.response?.status === 415)) showError(copy.cvUnsupportedType);
      else if (err.response?.status === 413 || msg.toLowerCase().includes("too large")) showError(copy.cvFileTooLarge);
      else showError(copy.cvUploadFailed);
    }
  };

  const handleRemoveCv = async () => {
    try {
      const r = await axios.delete(`${BASE_URL}/jobs/applicants/${id}/cv`, { withCredentials: true });
      setApplicant(r.data.data);
      showSuccess(copy.cvRemoveSuccess);
    } catch (err) {
      showError(err.response?.data?.message || copy.cvRemoveFailed);
    }
  };

  if (loading || !applicant) {
    return (
      <PageLayout title={copy.applicantDetailTitle} breadcrumbs={copy.breadcrumb}>
        <Box sx={{ p: 3 }}>{copy.loading}</Box>
      </PageLayout>
    );
  }

  return (
    <PageLayout title={copy.applicantDetailTitle} breadcrumbs={copy.breadcrumb}>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Button
          onClick={() => navigate("/jobs")}
          startIcon={<FiChevronLeft />}
          sx={{ alignSelf: "flex-start", textTransform: "none", fontWeight: 600, color: "var(--app-primary)", fontSize: '14px' }}
        >
          {copy.backToRecruitment}
        </Button>

        <ApplicantHeader applicant={applicant} onStageChange={handleStage} canEdit={canEdit} />

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1.4fr 1fr" }, gap: 2 }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <ApplicantQuickInfo applicant={applicant} />
            <ApplicantCoverLetter
              value={applicant.coverLetter}
              canEdit={canEdit}
              onSave={(coverLetter) => patch({ coverLetter }, copy.coverLetterSaveSuccess, copy.coverLetterSaveFailed)}
            />
            <ApplicantNotesSection
              value={applicant.notes}
              canEdit={canEdit}
              onSave={(notes) => patch({ notes }, copy.notesSaveSuccess, copy.notesSaveFailed)}
            />
          </Box>

          <ApplicantCvSection
            cvUrl={applicant.cvUrl}
            fullName={applicant.fullName}
            canEdit={canEdit}
            onUpload={handleUploadCv}
            onRemove={handleRemoveCv}
          />
        </Box>
      </Box>
    </PageLayout>
  );
};

export default ApplicantDetailPage;
