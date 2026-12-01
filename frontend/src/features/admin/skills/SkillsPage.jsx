import { useEffect, useState } from "react";
import {
  LuFolderKanban,
  LuLayers,
  LuPencil,
  LuPlus,
  LuRefreshCw,
  LuSearch,
  LuShieldAlert,
  LuSparkles,
  LuTrash2,
} from "react-icons/lu";
import {
  createAdminCategory,
  deleteAdminSkill,
  fetchAdminCategories,
  fetchAdminSkills,
  updateAdminCategory,
} from "../../../services/adminApi";
import "./SkillsPage.css";

const formatDate = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

function SkillsPage() {
  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [skillsTotal, setSkillsTotal] = useState(0);
  const [inactiveTotal, setInactiveTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [activeFilter, setActiveFilter] = useState("all");

  const [catModal, setCatModal] = useState(null); // { mode: "create" | "edit", category?: obj }
  const [catForm, setCatForm] = useState({ name: "", description: "", isActive: true });
  const [confirmDeleteSkill, setConfirmDeleteSkill] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(""), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    const loadCategoriesAndCounts = async () => {
      const [catRes, inactiveRes] = await Promise.allSettled([
        fetchAdminCategories(),
        fetchAdminSkills({ isActive: "false", page: 1, limit: 1 }),
      ]);
      if (cancelled) return;
      if (catRes.status === "fulfilled") {
        setCategories(catRes.value.items || []);
      }
      if (inactiveRes.status === "fulfilled") {
        setInactiveTotal(inactiveRes.value.total || 0);
      }
    };

    loadCategoriesAndCounts();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  useEffect(() => {
    let cancelled = false;

    const loadSkills = async () => {
      try {
        const res = await fetchAdminSkills({
          search: search || undefined,
          category: categoryFilter !== "all" ? categoryFilter : undefined,
          isActive: activeFilter !== "all" ? activeFilter : undefined,
          page,
          limit: 10,
        });
        if (cancelled) return;
        setSkills(res.items || []);
        setSkillsTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Failed to load skills.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadSkills();
    return () => {
      cancelled = true;
    };
  }, [search, categoryFilter, activeFilter, page, refreshTick]);

  const openCreateModal = () => {
    setCatForm({ name: "", description: "", isActive: true });
    setCatModal({ mode: "create" });
    setError("");
  };

  const openEditModal = (category) => {
    setCatForm({
      name: category.name || "",
      description: category.description || "",
      isActive: category.isActive !== false,
    });
    setCatModal({ mode: "edit", category });
    setError("");
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) {
      setError("Category name is required.");
      return;
    }

    setSaving(true);
    setError("");
    setFeedback("");

    try {
      if (catModal.mode === "create") {
        const res = await createAdminCategory({
          name: catForm.name.trim(),
          description: catForm.description.trim(),
        });
        setFeedback(res.message || "Category created.");
      } else {
        const res = await updateAdminCategory(catModal.category._id, {
          name: catForm.name.trim(),
          description: catForm.description.trim(),
          isActive: catForm.isActive,
        });
        setFeedback(res.message || "Category updated.");
      }
      setCatModal(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save category.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSkill = async () => {
    if (!confirmDeleteSkill) return;
    setSaving(true);
    setError("");
    setFeedback("");

    try {
      const res = await deleteAdminSkill(confirmDeleteSkill._id);
      setFeedback(res.message || "Skill removed.");
      setConfirmDeleteSkill(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to remove skill.");
    } finally {
      setSaving(false);
    }
  };

  const activeCategoriesCount = categories.filter((c) => c.isActive !== false).length;
  const topCategory = categories.reduce(
    (best, curr) => ((curr.skillsCount || 0) > (best?.skillsCount || 0) ? curr : best),
    null
  );

  return (
    <div className="skills-page">
      {/* Top Action Bar */}
      <div className="skills-top-bar">
        <span className="skills-top-meta">
          Manage official taxonomy classifications and moderate skill listings.
        </span>
        <button type="button" className="skills-add-btn" onClick={openCreateModal}>
          <LuPlus size={16} />
          Add Category
        </button>
      </div>

      {/* Row 1: 4 KPI Cards */}
      <section className="skills-kpi-row" aria-label="Skills and categories metrics">
        <article className="skills-kpi-card">
          <div>
            <span className="skills-kpi-label">Total Categories</span>
            <strong className="skills-kpi-value">{categories.length}</strong>
            <span className="skills-kpi-sub">{activeCategoriesCount} Active</span>
          </div>
          <div className="skills-kpi-icon">
            <LuFolderKanban size={18} />
          </div>
        </article>

        <article className="skills-kpi-card">
          <div>
            <span className="skills-kpi-label">Cataloged Skills</span>
            <strong className="skills-kpi-value">{skillsTotal}</strong>
            <span className="skills-kpi-sub">Matching current filter</span>
          </div>
          <div className="skills-kpi-icon">
            <LuLayers size={18} />
          </div>
        </article>

        <article className="skills-kpi-card">
          <div>
            <span className="skills-kpi-label">Inactive Listings</span>
            <strong className="skills-kpi-value">{inactiveTotal}</strong>
            <span className="skills-kpi-sub">Hidden from discovery</span>
          </div>
          <div className="skills-kpi-icon skills-kpi-icon--amber">
            <LuShieldAlert size={18} />
          </div>
        </article>

        <article className="skills-kpi-card">
          <div>
            <span className="skills-kpi-label">Top Volume Field</span>
            <strong className="skills-kpi-value">
              {topCategory ? topCategory.name : "—"}
            </strong>
            <span className="skills-kpi-sub">
              {topCategory ? `${topCategory.skillsCount} skills` : "No categories yet"}
            </span>
          </div>
          <div className="skills-kpi-icon">
            <LuSparkles size={18} />
          </div>
        </article>
      </section>

      {error && (
        <div className="admin-alert admin-alert--error" role="alert">
          {error}
        </div>
      )}
      {feedback && (
        <div className="admin-alert admin-alert--success" role="status">
          {feedback}
        </div>
      )}

      {/* Row 2: Official Categories Grid */}
      <section className="skills-section-card">
        <div className="skills-section-header">
          <div className="skills-section-title-wrap">
            <h2 className="skills-section-title">Official Categories</h2>
            <span className="skills-taxonomy-pill">
              System Taxonomy ({categories.length})
            </span>
          </div>
          <button
            type="button"
            className="skills-refresh-btn"
            onClick={() => setRefreshTick((t) => t + 1)}
          >
            <LuRefreshCw size={13} />
            Refresh
          </button>
        </div>

        {categories.length === 0 ? (
          <p className="skills-top-meta">
            No official categories created yet. Click &ldquo;Add Category&rdquo; to add one.
          </p>
        ) : (
          <div className="categories-grid">
            {categories.map((cat) => (
              <article key={cat._id} className="category-card">
                <div>
                  <div className="category-card-top">
                    <div>
                      <div className="category-name-row">
                        <span
                          className={`category-dot ${
                            cat.isActive === false ? "category-dot--inactive" : ""
                          }`}
                        />
                        <h3 className="category-name">{cat.name}</h3>
                      </div>
                      <span className="category-slug">/{cat.slug}</span>
                    </div>
                    <button
                      type="button"
                      className="category-edit-btn"
                      onClick={() => openEditModal(cat)}
                      aria-label={`Edit ${cat.name}`}
                    >
                      <LuPencil size={14} />
                    </button>
                  </div>
                  <p className="category-desc">
                    {cat.description || "No description provided."}
                  </p>
                </div>

                <div className="category-card-footer">
                  <span className="category-count-pill">
                    {cat.skillsCount || 0} skills
                  </span>
                  <span>Updated {formatDate(cat.updatedAt)}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Row 3: Skill Listings Moderation Table */}
      <section className="skills-table-card">
        <div className="skills-filter-bar">
          <div className="skills-search-wrap">
            <LuSearch className="skills-search-icon" size={15} />
            <input
              type="search"
              className="skills-search-input"
              placeholder="Search skills by name or description..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search skills"
            />
          </div>

          <div className="skills-filter-controls">
            <select
              className="skills-select"
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setPage(1);
                setCategoryFilter(e.target.value);
              }}
            >
              <option value="all">All Categories ({categories.length})</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>

            <div className="skills-segmented" role="group" aria-label="Skill status">
              {[
                { id: "all", label: "All" },
                { id: "true", label: "Active" },
                { id: "false", label: "Inactive" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`skills-seg-btn ${activeFilter === opt.id ? "active" : ""}`}
                  onClick={() => {
                    setPage(1);
                    setActiveFilter(opt.id);
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="skills-table-scroll">
          <table className="skills-table">
            <thead>
              <tr>
                <th>Skill Name</th>
                <th>Category</th>
                <th>Description</th>
                <th>Status</th>
                <th>Created Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6}>Loading skills...</td>
                </tr>
              ) : skills.length === 0 ? (
                <tr>
                  <td colSpan={6}>No skill listings match your filters.</td>
                </tr>
              ) : (
                skills.map((skill) => (
                  <tr key={skill._id}>
                    <td className="skill-name-cell">{skill.name}</td>
                    <td>
                      <span className="skill-cat-pill">{skill.category}</span>
                    </td>
                    <td>{skill.description || "—"}</td>
                    <td>
                      <span
                        className={`skill-status-pill ${
                          skill.isActive !== false
                            ? "skill-status-pill--active"
                            : "skill-status-pill--inactive"
                        }`}
                      >
                        {skill.isActive !== false ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>{formatDate(skill.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="skill-remove-btn"
                        onClick={() => setConfirmDeleteSkill(skill)}
                      >
                        <LuTrash2 size={13} />
                        Remove
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="skills-pagination">
          <span>
            Showing {skills.length} of {skillsTotal} skills (Page {page} of {totalPages})
          </span>
          <div className="pagination-btns">
            <button
              type="button"
              className="page-btn"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="page-btn"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* Add / Edit Category Modal */}
      {catModal && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setCatModal(null)}
        >
          <form
            className="admin-modal-card"
            onSubmit={handleSaveCategory}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="admin-modal-title">
              {catModal.mode === "create" ? "Add Official Category" : "Edit Category"}
            </h2>

            <div className="skills-form-group">
              <label htmlFor="catName" className="skills-form-label">
                Category Name
              </label>
              <input
                id="catName"
                className="skills-form-input"
                placeholder="e.g. Data Science"
                value={catForm.name}
                onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>

            <div className="skills-form-group">
              <label htmlFor="catDesc" className="skills-form-label">
                Description (optional)
              </label>
              <textarea
                id="catDesc"
                className="skills-form-input"
                rows={3}
                placeholder="Short summary of skills in this category..."
                value={catForm.description}
                onChange={(e) =>
                  setCatForm((f) => ({ ...f, description: e.target.value }))
                }
              />
            </div>

            {catModal.mode === "edit" && (
              <label className="skills-checkbox-row">
                <input
                  type="checkbox"
                  checked={catForm.isActive}
                  onChange={(e) =>
                    setCatForm((f) => ({ ...f, isActive: e.target.checked }))
                  }
                />
                Category is active
              </label>
            )}

            <div className="admin-modal-actions">
              <button
                type="button"
                className="skills-refresh-btn"
                onClick={() => setCatModal(null)}
                disabled={saving}
              >
                Cancel
              </button>
              <button type="submit" className="skills-add-btn" disabled={saving}>
                {saving ? "Saving..." : "Save Category"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Skill Modal */}
      {confirmDeleteSkill && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmDeleteSkill(null)}
        >
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="admin-modal-title">Remove Skill Listing?</h2>
            <p className="admin-modal-body">
              Are you sure you want to permanently remove{" "}
              <strong>{confirmDeleteSkill.name}</strong> ({confirmDeleteSkill.category})?
            </p>
            <div className="admin-modal-actions">
              <button
                type="button"
                className="skills-refresh-btn"
                onClick={() => setConfirmDeleteSkill(null)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="button"
                className="skill-remove-btn"
                onClick={handleDeleteSkill}
                disabled={saving}
              >
                {saving ? "Removing..." : "Confirm Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SkillsPage;
