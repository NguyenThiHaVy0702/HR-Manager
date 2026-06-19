import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import "./UserManagement.css";
import useFetchApi from "../../hooks/useFetchApi.jsx";
import BASE_URL from "../../config/api.js";
import { useSelector } from "react-redux";
import { useMemo, useState, useEffect, useRef } from "react";
import { appText } from "../../i18n/appText.js";
import { ADMIN_ROLE, MANAGER_ROLE } from "../../consts/layoutConstants.jsx";
import UserOveral from "./components/UserOveral.jsx";
import PopBox from "./components/PopBox.jsx";
import {
  FiSearch,
  FiList,
  FiChevronLeft,
  FiChevronRight,
  FiFilter,
  FiChevronDown,
} from "react-icons/fi";
import { useToast } from "../../contexts/ToastContext.jsx";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";

const CustomDropdown = ({ value, onChange, options, icon: Icon }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption =
    options.find((opt) => opt.value === value) || options[0];

  return (
    <div
      className="custom-filter-dropdown"
      ref={containerRef}
      onClick={() => setIsOpen(!isOpen)}
    >
      <div className="custom-filter-trigger">
        {Icon && <Icon size={16} />}
        <span>{selectedOption.label}</span>
        <FiChevronDown
          size={14}
          className={`dropdown-arrow ${isOpen ? "open" : ""}`}
        />
      </div>

      {isOpen && (
        <div className="custom-filter-menu">
          {options.map((opt) => (
            <div
              key={opt.value}
              className={`custom-filter-item ${value === opt.value ? "selected" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                onChange(opt.value);
                setIsOpen(false);
              }}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function UserManagement() {
  const userRoles = useSelector((state) => state.user?.user?.roles);
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].userManagement;
  const [currentPage, setCurrentPage] = useState(1);
  const { showError } = useToast();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentPage]);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("id");
  const [activePopUser, setActivePopUser] = useState(null);
  const [localUpdates, setLocalUpdates] = useState({});

  const handleUserUpdated = (userId, updatedFields) => {
    setLocalUpdates((prev) => ({
      ...prev,
      [userId]: { ...(prev[userId] || {}), ...updatedFields },
    }));
  };

  const roles = useMemo(() => userRoles || [], [userRoles]);

  const isAdmin = roles.includes(ADMIN_ROLE);
  const isManager = roles.includes(MANAGER_ROLE);

  const endpoint = isAdmin
    ? `${BASE_URL}/user/?page=${currentPage}`
    : isManager
      ? `${BASE_URL}/user/manager?page=${currentPage}`
      : null;

  const {
    data: results,
    loading: usersLoading,
    error: usersError,
  } = useFetchApi({
    url: endpoint,
    initLoading: !!endpoint,
    options: { withCredentials: true },
  });

  const users = useMemo(() => {
    const userList = results?.data?.users ?? [];
    return userList.map((u) => {
      const updates = localUpdates[u.user_id];
      return updates ? { ...u, ...updates } : u;
    });
  }, [results, localUpdates]);

  // console.log(users);

  const pagination = results?.data?.meta ?? {};
  const { totalPages, hasNext, hasPrev } = pagination;

  const pageNumbers = totalPages
    ? Array.from({ length: totalPages }, (_, i) => i + 1)
    : [1];

  const getRolesStr = (u) =>
    Array.isArray(u.roles) ? u.roles.join(", ") : (u.roles ?? "");

  const filteredAndSortedUsers = useMemo(() => {
    let list = [...users];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (u) =>
          u.name?.toLowerCase().includes(q) ||
          u.user_id?.toString().includes(q) ||
          u.email?.toLowerCase().includes(q) ||
          getRolesStr(u).toLowerCase().includes(q) ||
          u.department_name?.toLowerCase().includes(q),
      );
    }

    const getRolesSortKey = (u) =>
      Array.isArray(u.roles) ? (u.roles[0] ?? "") : (u.roles ?? "");

    switch (sortBy) {
      case "name":
        list.sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
        break;
      case "job":
        list.sort((a, b) =>
          getRolesSortKey(a).localeCompare(getRolesSortKey(b)),
        );
        break;
      case "department":
        list.sort((a, b) =>
          (a.department_name ?? "").localeCompare(b.department_name ?? ""),
        );
        break;
      case "date":
        list.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        break;
      default:
        list.sort((a, b) => a.user_id - b.user_id);
        break;
    }

    return list;
  }, [users, search, sortBy]);

  const handleListClick = (user) => {
    setActivePopUser((prev) => (prev?.user_id === user.user_id ? null : user));
  };

  const handlePrev = () => {
    if (hasPrev) setCurrentPage((prev) => prev - 1);
  };

  const handleNext = () => {
    if (hasNext) setCurrentPage((prev) => prev + 1);
  };

  if (usersLoading) {
    return (
      <PageLayout>
        <div className="loading">{copy.loading || "Loading..."}</div>
      </PageLayout>
    );
  }

  if (usersError) {
    // return (
    //   <PageLayout>
    //     <div className="error">Error loading users: {usersError}</div>
    //   </PageLayout>
    // );
    showError(usersError);
  }

  return (
    <PageLayout>
      <main className="user-container">
        <div className="leave-page-header">
          <div className="leave-header-left">
            <div>
              <h1 className="leave-page-title">{copy.title}</h1>
            </div>
          </div>
        </div>

        <UserOveral data={results} />

        {activePopUser && (
          <PopBox
            data={activePopUser}
            onClose={() => setActivePopUser(null)}
            onUserUpdated={handleUserUpdated}
          />
        )}
        <section className="leave-surface user-activity-section">
          <div className="user-activity-head">
            <h2 id="h2">{copy.employeeList}</h2>
            <div className="head-utils">
              <div className="search-bar">
                <FiSearch size={14} />
                <input
                  type="text"
                  placeholder={copy.searchPlaceholder}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div
                className="filter"
                style={{ display: "flex", alignItems: "center", gap: "10px" }}
              >
                <label
                  htmlFor="sort-select"
                  style={{
                    fontSize: "13px",
                    fontWeight: "600",
                    color: "#64748b",
                  }}
                >
                  {copy.sortBy}
                </label>
                <CustomDropdown
                  value={sortBy}
                  onChange={setSortBy}
                  options={[
                    { value: "id", label: copy.sortOptions.id },
                    { value: "name", label: copy.sortOptions.name },
                    { value: "job", label: copy.sortOptions.job },
                    { value: "department", label: copy.sortOptions.department },
                    { value: "date", label: copy.sortOptions.date },
                  ]}
                />
              </div>
            </div>
          </div>

          <div className="user-table-scroll">
            <table className="employee-table">
              <thead>
                <tr>
                  <th>{copy.table.id}</th>
                  <th>{copy.table.name}</th>
                  <th>{copy.table.jobTitle}</th>
                  <th>{copy.table.department}</th>
                  <th>{copy.table.empType}</th>
                  <th>{copy.table.workModel}</th>
                  <th>{copy.table.joinDate}</th>
                  <th>{copy.table.action}</th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      style={{ textAlign: "center", padding: "24px" }}
                    >
                      {copy.noEmployees}
                    </td>
                  </tr>
                ) : (
                  filteredAndSortedUsers.map((user) => {
                    const initials = (user.name ?? "?")
                      .split(" ")
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")
                      .toUpperCase();
                    return (
                      <tr key={user.user_id}>
                        <td>
                          <span className="emp-id">{user.user_id}</span>
                        </td>
                        <td>
                          <div className="emp-name-cell">
                            <div className="emp-avatar">{initials}</div>
                            <span>{user.name}</span>
                          </div>
                        </td>
                        <td>{getRolesStr(user)}</td>
                        <td>{user.department_name ?? "—"}</td>
                        <td>
                          <span
                            className={`emp-type-badge ${user.employment_type?.toLowerCase().replace(" ", "-")}`}
                          >
                            {user.employment_type === "Full-Time" ? appText[locale].common.employmentTypes.fullTime :
                             user.employment_type === "Part-Time" ? appText[locale].common.employmentTypes.partTime :
                             user.employment_type === "Freelance" ? appText[locale].common.employmentTypes.freelance :
                             user.employment_type === "Internship" ? appText[locale].common.employmentTypes.internship :
                             user.employment_type === "Contract" ? appText[locale].common.employmentTypes.contract : user.employment_type}
                          </span>
                        </td>
                        <td>
                          <div
                            className={`work-model-container ${user.work_model?.toLowerCase().replace("-", "")}`}
                          >
                            <span className="dot"></span>
                            <span className="label">
                                {user.work_model === "Remote" ? appText[locale].common.workModels.remote :
                                 user.work_model === "Hybrid" ? appText[locale].common.workModels.hybrid :
                                 user.work_model === "On-Site" ? appText[locale].common.workModels.onSite : user.work_model}
                            </span>
                          </div>
                        </td>
                        <td>
                          {new Date(user.created_at).toLocaleDateString(
                            language === "vi-VN" ? "vi-VN" : "en-GB",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            },
                          )}
                        </td>
                        <td>
                          <button
                            onClick={() => handleListClick(user)}
                            aria-label="View details"
                          >
                            <FiList size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="user-pagination">
            <div className="pagination-info">
              {copy.showingCount(filteredAndSortedUsers.length)}
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                onClick={handlePrev}
                disabled={!hasPrev}
              >
                <FiChevronLeft />
              </button>
              {pageNumbers.map((page) => (
                <button
                  type="button"
                  key={page}
                  className={`pagination-btn ${page === currentPage ? "active" : ""}`}
                  onClick={() => setCurrentPage(page)}
                  disabled={page === currentPage}
                >
                  {page}
                </button>
              ))}
              <button
                className="pagination-btn"
                onClick={handleNext}
                disabled={!hasNext}
              >
                <FiChevronRight />
              </button>
            </div>
          </div>
        </section>
      </main>
    </PageLayout>
  );
}
