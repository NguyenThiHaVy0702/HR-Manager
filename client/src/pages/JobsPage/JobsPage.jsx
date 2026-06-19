import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Box } from "@mui/material";
import { FiPlus } from "react-icons/fi";
import axios from "axios";
import BASE_URL from "../../config/api.js";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import SummaryCards from "./components/SummaryCards.jsx";
import ApplicantResources from "./components/ApplicantResources.jsx";
import CurrentVacancies from "./components/CurrentVacancies.jsx";
import ApplicantsTable from "./components/ApplicantsTable.jsx";
import JobFormModal from "./components/JobFormModal.jsx";
import Schedules from "./components/Schedules.jsx";
import QuickScheduleModal from "./components/QuickScheduleModal.jsx";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { useToast } from "../../contexts/ToastContext.jsx";
import { appText } from "../../i18n/appText.js";
import { useSelector } from "react-redux";
import "./JobsPage.css";

const DEFAULT_LIMIT = 5;

const JobsPage = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isQuickScheduleOpen, setIsQuickScheduleOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [vacanciesData, setVacanciesData] = useState({ data: [], meta: {} });
  const [applicantsData, setApplicantsData] = useState({ data: [], meta: {} });

  const [applicantsPage, setApplicantsPage] = useState(1);
  const [applicantsLimit, setApplicantsLimit] = useState(DEFAULT_LIMIT);
  const [currentStage, setCurrentStage] = useState("All");
  const [pageLoading, setPageLoading] = useState(true);
  // const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const { language } = useAppPreferences();
  const { showError, showSuccess } = useToast();

  const userData = useSelector((state) => state.user);
  const roles = userData?.user?.roles || [];
  const canEdit = roles.some(role => ["ADMIN", "HR", "MANAGER"].includes(role));

  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].jobs;

  const fetchDashboard = async () => {
    const response = await axios.get(`${BASE_URL}/jobs/dashboard`, {
      withCredentials: true,
    });
    setDashboardData(response.data.data);
  };

  const fetchDepartments = async () => {
    const response = await axios.get(`${BASE_URL}/jobs/departments`, {
      withCredentials: true,
    });
    setDepartments(response.data.data || []);
  };

  const fetchVacancies = async () => {
    const response = await axios.get(`${BASE_URL}/jobs`, {
      withCredentials: true,
      params: { page: 1, limit: 8 },
    });
    setVacanciesData({
      data: response.data.data || [],
      meta: response.data.meta || {},
    });
  };

  const fetchApplicants = async (
    page = applicantsPage,
    stage = currentStage,
    limit = applicantsLimit,
  ) => {
    const response = await axios.get(`${BASE_URL}/jobs/applicants`, {
      withCredentials: true,
      params: {
        page,
        limit,
        ...(stage !== "All" ? { stage } : {}),
      },
    });

    setApplicantsData({
      data: response.data.data || [],
      meta: response.data.meta || {},
    });
  };

  const fetchInitialData = async () => {
    setPageLoading(true);
    // setError(null);

    try {
      await Promise.all([
        fetchDashboard(),
        fetchDepartments(),
        fetchVacancies(),
        fetchApplicants(1, "All"),
      ]);
    } catch (err) {
      const message = err.response?.data?.message || err.message;
      // setError(message);
      showError(message);
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (!pageLoading) {
      fetchVacancies().catch((err) => showError(err.response?.data?.message || err.message));
    }
  }, [pageLoading]);

  useEffect(() => {
    if (!pageLoading) {
      fetchApplicants(applicantsPage, currentStage, applicantsLimit).catch((err) => {
        // setError(err.response?.data?.message || err.message);
        showError(err.response?.data?.message || err.message);
      });
    }
  }, [applicantsPage, currentStage, applicantsLimit]);

  const handleEditJob = (job) => {
    setEditingJob(job);
    setIsModalOpen(true);
  };

  const refreshListingData = async () => {
    await Promise.all([
      fetchDashboard(),
      fetchVacancies(),
      fetchApplicants(applicantsPage, currentStage, applicantsLimit),
    ]);
  };

  const handleDeleteJob = async (job) => {
    if (!window.confirm(copy.deleteConfirm)) return;

    try {
      await axios.delete(`${BASE_URL}/jobs/${job.id}`, {
        withCredentials: true,
      });

      await Promise.all([fetchDashboard(), fetchVacancies()]);
      showSuccess(copy.deleteSuccess || "Job deleted successfully");
    } catch (err) {
      console.error(err);
      showError(err.response?.data?.message || copy.deleteFailed);
    }
  };

  const handleSubmitJob = async (formData) => {
    setSaving(true);
    try {
      if (editingJob) {
        await axios.patch(`${BASE_URL}/jobs/${editingJob.id}`, formData, {
          withCredentials: true,
        });
        showSuccess(copy.updateSuccess || "Job updated successfully");
      } else {
        await axios.post(`${BASE_URL}/jobs`, formData, {
          withCredentials: true,
        });
        showSuccess(copy.createSuccess || "Job created successfully");
      }

      closeModal();
      await refreshListingData();
    } catch (err) {
      console.error(err);
      // alert(editingJob ? copy.updateFailed : copy.createFailed || "Save failed");
      showError(editingJob ? copy.updateFailed : copy.createFailed || copy.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingJob(null);
  };

  const handleViewJob = (job) => navigate(`/jobs/${job.id}`);


  const handleApplicantStageChange = (stage) => {
    setCurrentStage(stage);
    setApplicantsPage(1);
  };

  const handleUpdateApplicantStage = async (applicantId, newStage) => {
    try {
      await axios.patch(
        `${BASE_URL}/jobs/applicants/${applicantId}/stage`,
        { stage: newStage },
        { withCredentials: true },
      );
      // Refresh applicants list
      await fetchApplicants(applicantsPage, currentStage);
      showSuccess(copy.updateStatusSuccess || "Applicant stage updated successfully");
    } catch (err) {
      console.error(err);
      showError(err.response?.data?.message || copy.updateApplicantFailed);
    }
  };

  if (pageLoading || !dashboardData) {
    return (
      <PageLayout title={copy.title} breadcrumbs={copy.breadcrumb}>
        <div className="jobs-page-container" style={{ padding: "20px" }}>
          {copy.loading}
        </div>
      </PageLayout>
    );
  }

  // Error display - commented out to use toast instead
  // if (error) {
  //   return (
  //     <PageLayout title={copy.title} breadcrumbs={copy.breadcrumb}>
  //       <div
  //         className="jobs-page-container"
  //         style={{ padding: "20px", color: "red" }}
  //       >
  //         {copy.error}: {error}
  //       </div>
  //     </PageLayout>
  //   );
  // }

  const handleApplicantsLimitChange = (newLimit) => {
    setApplicantsLimit(newLimit);
    setApplicantsPage(1); // Reset to first page
  };

  return (
    <PageLayout title={copy.title} breadcrumbs={copy.breadcrumb}>
      <div className="jobs-page-container">
        <div className="jobs-page-header">
          <div>
            <h1 className="jobs-page-title">{copy.title}</h1>
          </div>
          <Button
            variant="contained"
            startIcon={<FiPlus />}
            onClick={() => setIsModalOpen(true)}
            sx={{
              bgcolor: "var(--app-primary)",
              "&:hover": {
                bgcolor: "var(--app-primary-hover)",
                transform: "translateY(-1px)",
                boxShadow: "0 6px 20px rgba(15, 92, 77, 0.25)",
              },
              borderRadius: "999px",
              textTransform: "none",
              fontSize: "14px",
              fontWeight: 700,
              px: 3.5,
              py: 1,
              boxShadow: "0 4px 14px rgba(15, 92, 77, 0.15)",
              transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
            }}
          >
            {copy.createJd}
          </Button>
        </div>

        <div className="jobs-grid">
          <div className="jobs-grid-left">
            <SummaryCards overview={dashboardData.overview} trend={dashboardData.applicationTrend} />
            <div className="kpi-panels-row">
              <div className="resources-wrapper">
                <ApplicantResources resources={dashboardData.applicantResources?.slice(0, 4)} />
              </div>
              <div className="schedules-wrapper">
                <Schedules schedules={dashboardData.schedules} onQuickCreate={() => setIsQuickScheduleOpen(true)} />
              </div>
            </div>

            <CurrentVacancies
              vacancies={vacanciesData.data}
              onEdit={handleEditJob}
              onDelete={handleDeleteJob}
              onView={handleViewJob}
              canEdit={canEdit}
            />

            <ApplicantsTable
              applicants={applicantsData.data}
              currentTab={currentStage}
              onTabChange={handleApplicantStageChange}
              onViewApplicant={(row) => navigate(`/applicants/${row.id}`)}
              onUpdateStatus={handleUpdateApplicantStage}
              pagination={applicantsData.meta}
              onPageChange={setApplicantsPage}
              onLimitChange={handleApplicantsLimitChange}
              label={copy.applicants}
            />
          </div>

          <div className="jobs-grid-right">
          </div>
        </div>
      </div>

      <JobFormModal
        open={isModalOpen}
        onClose={closeModal}
        onSubmit={handleSubmitJob}
        departments={departments}
        initialData={editingJob}
        loading={saving}
      />

      <QuickScheduleModal
        open={isQuickScheduleOpen}
        onClose={() => setIsQuickScheduleOpen(false)}
        onSubmitSuccess={fetchDashboard}
      />

    </PageLayout>
  );
};

export default JobsPage;