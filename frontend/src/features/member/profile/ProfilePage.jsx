import { useEffect, useState } from "react";
import {
  LuAward,
  LuBookOpen,
  LuCalendar,
  LuCheck,
  LuCircleCheck,
  LuClock,
  LuExternalLink,
  LuPencil,
  LuPlus,
  LuRefreshCw,
  LuShieldCheck,
  LuSlidersHorizontal,
  LuSparkles,
  LuTrash2,
  LuUpload,
  LuUserCheck,
  LuX,
} from "react-icons/lu";
import api from "../../../services/api";
import { useAuth } from "../../../context/AuthContext";
import "./ProfilePage.css";

const WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

const PROFICIENCY_LEVELS = [
  "beginner",
  "intermediate",
  "advanced",
  "expert",
];

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || "U").slice(0, 2).toUpperCase();
}

function formatMonthYear(dateValue) {
  if (!dateValue) return "";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function resizeImageToDataUrl(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => reject(new Error("Invalid image file."));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

function ProfilePage() {
  const { user, updateUser, update2FASetting } = useAuth();
  const [profile, setProfile] = useState(null);
  const [toggling2FA, setToggling2FA] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    bio: "",
    profilePicture: "",
  });

  const [availability, setAvailability] = useState({
    days: [],
    timezone: "Asia/Kolkata",
  });

  const [availableSkills, setAvailableSkills] = useState([]);
  const [verifications, setVerifications] = useState([]);

  const [verificationForm, setVerificationForm] = useState({
    skill: "",
    certificateName: "",
    issuingOrganization: "",
    certificateUrl: "",
    issueDate: "",
  });

  const [submittingVerification, setSubmittingVerification] = useState(false);

  const [skillsForm, setSkillsForm] = useState({
    skillsOffered: [],
    skillsWanted: [],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editingAvailability, setEditingAvailability] = useState(false);
  const [editingSkills, setEditingSkills] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [todayIso] = useState(() => new Date().toISOString().split("T")[0]);

  useEffect(() => {
    let cancelled = false;

    async function loadProfileData() {
      try {
        const [profileResponse, skillsResponse, verificationsResponse] =
          await Promise.all([
            api.get("/member/profile"),
            api.get("/member/profile/skills/available"),
            api.get("/member/profile/verifications"),
          ]);

        if (cancelled) return;

        const data = profileResponse.data.profile;

        setProfile(data);
        setAvailableSkills(skillsResponse.data.skills || []);
        setVerifications(verificationsResponse.data.verifications || []);

        setFormData({
          name: data.name || "",
          bio: data.bio || "",
          profilePicture: data.profilePicture || "",
        });

        setAvailability({
          days: data.availability?.days || [],
          timezone: data.availability?.timezone || "Asia/Kolkata",
        });

        setSkillsForm({
          skillsOffered: (data.skillsOffered || []).map((item) => ({
            skill: item.skill._id,
            level: item.level,
          })),
          skillsWanted: (data.skillsWanted || []).map((skill) => skill._id),
        });
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Failed to load profile");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProfileData();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  const handleProfileChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleProfilePictureFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WebP).");
      return;
    }
    try {
      setError("");
      const dataUrl = await resizeImageToDataUrl(file);
      setFormData((current) => ({ ...current, profilePicture: dataUrl }));
    } catch (err) {
      setError(err.message || "Failed to process image.");
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await api.put("/member/profile", formData);
      const updated = response.data.profile;
      setProfile(updated);
      updateUser({
        name: updated.name,
        profilePicture: updated.profilePicture,
      });
      setEditing(false);
      setMessage("Profile updated successfully");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleProfileCancel = () => {
    setFormData({
      name: profile.name || "",
      bio: profile.bio || "",
      profilePicture: profile.profilePicture || "",
    });
    setEditing(false);
    setError("");
  };

  const toggleOfferedSkill = (skillId) => {
    setSkillsForm((current) => {
      const exists = current.skillsOffered.some(
        (item) => item.skill === skillId
      );

      return {
        skillsOffered: exists
          ? current.skillsOffered.filter((item) => item.skill !== skillId)
          : [
              ...current.skillsOffered,
              { skill: skillId, level: "beginner" },
            ],
        skillsWanted: current.skillsWanted.filter((id) => id !== skillId),
      };
    });
  };

  const toggleWantedSkill = (skillId) => {
    setSkillsForm((current) => {
      const exists = current.skillsWanted.includes(skillId);

      return {
        ...current,
        skillsWanted: exists
          ? current.skillsWanted.filter((id) => id !== skillId)
          : [...current.skillsWanted, skillId],
      };
    });
  };

  const updateSkillLevel = (skillId, level) => {
    setSkillsForm((current) => ({
      ...current,
      skillsOffered: current.skillsOffered.map((item) =>
        item.skill === skillId ? { ...item, level } : item
      ),
    }));
  };

  const handleSkillsSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await api.put("/member/profile/skills", skillsForm);
      const updatedProfile = response.data.profile;

      setProfile(updatedProfile);
      setSkillsForm({
        skillsOffered: (updatedProfile.skillsOffered || []).map((item) => ({
          skill: item.skill._id,
          level: item.level,
        })),
        skillsWanted: (updatedProfile.skillsWanted || []).map(
          (skill) => skill._id
        ),
      });

      setEditingSkills(false);
      setMessage("Skills updated successfully");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update skills");
    } finally {
      setSaving(false);
    }
  };

  const handleSkillsCancel = () => {
    setSkillsForm({
      skillsOffered: (profile.skillsOffered || []).map((item) => ({
        skill: item.skill._id,
        level: item.level,
      })),
      skillsWanted: (profile.skillsWanted || []).map((skill) => skill._id),
    });

    setEditingSkills(false);
    setError("");
  };

  const toggleDay = (day) => {
    setAvailability((current) => {
      const exists = current.days.some((entry) => entry.day === day);

      return {
        ...current,
        days: exists
          ? current.days.filter((entry) => entry.day !== day)
          : [...current.days, { day, slots: [] }],
      };
    });
  };

  const addSlot = (day) => {
    setAvailability((current) => ({
      ...current,
      days: current.days.map((entry) =>
        entry.day === day
          ? {
              ...entry,
              slots: [...entry.slots, { start: "09:00", end: "10:00" }],
            }
          : entry
      ),
    }));
  };

  const updateSlot = (day, index, field, value) => {
    setAvailability((current) => ({
      ...current,
      days: current.days.map((entry) =>
        entry.day === day
          ? {
              ...entry,
              slots: entry.slots.map((slot, i) =>
                i === index ? { ...slot, [field]: value } : slot
              ),
            }
          : entry
      ),
    }));
  };

  const removeSlot = (day, index) => {
    setAvailability((current) => ({
      ...current,
      days: current.days.map((entry) =>
        entry.day === day
          ? {
              ...entry,
              slots: entry.slots.filter((_, i) => i !== index),
            }
          : entry
      ),
    }));
  };

  const handleAvailabilitySave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await api.put("/member/profile", { availability });
      setProfile(response.data.profile);
      setAvailability({
        days: response.data.profile.availability.days,
        timezone: response.data.profile.availability.timezone,
      });

      setEditingAvailability(false);
      setMessage("Availability updated successfully");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update availability"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAvailabilityCancel = () => {
    setAvailability({
      days: profile.availability?.days || [],
      timezone: profile.availability?.timezone || "Asia/Kolkata",
    });

    setEditingAvailability(false);
    setError("");
  };

  const handleVerificationChange = (e) => {
    setVerificationForm((current) => ({
      ...current,
      [e.target.name]: e.target.value,
    }));
  };

  const handleVerificationSubmit = async (e) => {
    e.preventDefault();
    setSubmittingVerification(true);
    setError("");
    setMessage("");

    try {
      const response = await api.post(
        "/member/profile/verifications",
        verificationForm
      );

      setVerifications((current) => [
        response.data.verification,
        ...current,
      ]);

      setVerificationForm({
        skill: "",
        certificateName: "",
        issuingOrganization: "",
        certificateUrl: "",
        issueDate: "",
      });

      setMessage("Verification submitted successfully");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to submit verification"
      );
    } finally {
      setSubmittingVerification(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-page">
        <div className="profile-card">Loading profile...</div>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="profile-page">
        <div className="profile-alert profile-alert--error">{error}</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="profile-page">
        <div className="profile-card">Profile not found.</div>
      </div>
    );
  }

  const approvedSkillIds = new Set(
    verifications
      .filter((v) => v.status === "approved" && v.skill?._id)
      .map((v) => v.skill._id)
  );
  const isVerifiedMember =
    Boolean(profile.isVerified) || approvedSkillIds.size > 0;
  const memberSince = formatMonthYear(profile.createdAt);

  return (
    <div className="profile-page">
      <div className="profile-page-header">
        <span className="profile-eyebrow">
          <LuUserCheck size={13} />
          Member Dashboard
        </span>
        <h1 className="profile-title">My Profile</h1>
        <p className="profile-subtitle">
          Manage your personal profile, exchange preferences, and availability.
        </p>
      </div>

      {error && (
        <div role="alert" className="profile-alert profile-alert--error">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="profile-alert profile-alert--success">
          {message}
        </div>
      )}

      {/* ── Profile Overview Card ───────────────────────────────────────────── */}
      <section className="profile-card" aria-label="Profile overview">
        {editing ? (
          <form onSubmit={handleProfileSave} className="profile-form">
            <div className="profile-card-head" style={{ marginBottom: 4 }}>
              <h2 className="profile-card-title">Edit Profile</h2>
            </div>

            <div className="profile-field">
              <span className="profile-label">Profile Picture</span>
              <div className="profile-photo-editor">
                <div className="profile-avatar-circle profile-avatar-circle--sm">
                  {formData.profilePicture ? (
                    <img src={formData.profilePicture} alt="Preview" />
                  ) : (
                    getInitials(formData.name || profile.name)
                  )}
                </div>
                <div className="profile-photo-controls">
                  <div className="profile-photo-btns">
                    <label
                      className="profile-btn-secondary"
                      style={{ cursor: "pointer" }}
                    >
                      <LuUpload size={13} />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={handleProfilePictureFile}
                      />
                    </label>
                    {formData.profilePicture && (
                      <button
                        type="button"
                        className="profile-btn-secondary"
                        onClick={() =>
                          setFormData((c) => ({ ...c, profilePicture: "" }))
                        }
                      >
                        <LuX size={13} />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                  <input
                    id="profilePicture"
                    name="profilePicture"
                    type="text"
                    className="profile-input"
                    placeholder="Or paste an image URL (https://...)"
                    aria-label="Profile Picture URL"
                    value={
                      formData.profilePicture.startsWith("data:")
                        ? ""
                        : formData.profilePicture
                    }
                    onChange={handleProfileChange}
                  />
                </div>
              </div>
            </div>

            <div className="profile-field">
              <label htmlFor="name" className="profile-label">
                Name
              </label>
              <input
                id="name"
                name="name"
                className="profile-input"
                value={formData.name}
                onChange={handleProfileChange}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="bio" className="profile-label">
                Bio
              </label>
              <textarea
                id="bio"
                name="bio"
                className="profile-textarea"
                value={formData.bio}
                onChange={handleProfileChange}
                maxLength={500}
              />
            </div>

            <div className="profile-form-actions">
              <button
                type="submit"
                className="profile-btn-primary"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Profile"}
              </button>
              <button
                type="button"
                className="profile-btn-secondary"
                onClick={handleProfileCancel}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="profile-summary">
            <div className="profile-summary-left">
              <div className="profile-avatar-wrap">
                <div className="profile-avatar-circle">
                  {profile.profilePicture ? (
                    <img src={profile.profilePicture} alt={profile.name} />
                  ) : (
                    getInitials(profile.name)
                  )}
                </div>
                {isVerifiedMember && (
                  <span
                    className="profile-avatar-check"
                    title="Verified Member"
                  >
                    <LuCheck size={13} />
                  </span>
                )}
              </div>

              <div>
                <div className="profile-name-row">
                  <h2 className="profile-name">{profile.name}</h2>
                  {isVerifiedMember && (
                    <span className="profile-verified-pill">
                      <LuCircleCheck size={12} />
                      Verified Member
                    </span>
                  )}
                </div>
                <p className="profile-handle">@{profile.username}</p>
                <p className="profile-bio">
                  {profile.bio || "No bio added yet."}
                </p>

                <div className="profile-meta-strip">
                  {memberSince && (
                    <span className="profile-meta-item">
                      <LuCalendar size={13} />
                      Member since {memberSince}
                    </span>
                  )}
                  <span className="profile-meta-item">
                    <LuAward size={13} />
                    {approvedSkillIds.size} Verified{" "}
                    {approvedSkillIds.size === 1 ? "Skill" : "Skills"}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="profile-btn-secondary"
              onClick={() => setEditing(true)}
            >
              <LuPencil size={13} />
              Edit Profile
            </button>
          </div>
        )}
      </section>

      {/* ── My Skills Card ──────────────────────────────────────────────────── */}
      <section className="profile-card" aria-label="My Skills">
        <div className="profile-card-head">
          <div>
            <h2 className="profile-card-title">My Skills</h2>
            <p className="profile-card-sub">
              Skills you offer to teach and competencies you are looking to
              learn.
            </p>
          </div>

          {!editingSkills && (
            <button
              type="button"
              className="profile-btn-secondary"
              onClick={() => setEditingSkills(true)}
            >
              <LuSlidersHorizontal size={13} />
              Edit Skills
            </button>
          )}
        </div>

        {!editingSkills ? (
          <div className="profile-skills-columns">
            <div>
              <div className="profile-skills-col-head">
                <span className="profile-skills-col-title">
                  <LuBookOpen size={13} />
                  Skills I Can Teach
                </span>
                <span className="profile-count-pill">
                  {profile.skillsOffered?.length || 0} Active
                </span>
              </div>

              {profile.skillsOffered?.length ? (
                <div className="profile-skill-list">
                  {profile.skillsOffered.map((item) => {
                    const isVerified = approvedSkillIds.has(item.skill?._id);
                    return (
                      <div key={item._id} className="profile-skill-row">
                        <span className="profile-skill-left">
                          <LuBookOpen
                            size={15}
                            className="profile-skill-icon"
                          />
                          {item.skill?.name}
                        </span>
                        <span className="profile-skill-level">
                          {item.level}
                          {isVerified && <LuCircleCheck size={14} />}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="profile-empty-note">No skills offered yet.</p>
              )}
            </div>

            <div>
              <div className="profile-skills-col-head">
                <span className="profile-skills-col-title profile-skills-col-title--learn">
                  <LuSparkles size={13} />
                  Skills I Want to Learn
                </span>
                <span className="profile-count-pill profile-count-pill--slate">
                  {profile.skillsWanted?.length || 0} Desired
                </span>
              </div>

              {profile.skillsWanted?.length ? (
                <div className="profile-skill-list">
                  {profile.skillsWanted.map((skill) => (
                    <div
                      key={skill._id}
                      className="profile-skill-row profile-skill-row--learn"
                    >
                      <span className="profile-skill-left">
                        <LuSparkles
                          size={15}
                          className="profile-skill-icon--learn"
                        />
                        {skill.name}
                      </span>
                      <span className="profile-skill-level profile-skill-level--learn">
                        Learning
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="profile-empty-note">No skills selected yet.</p>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSkillsSave} className="profile-form">
            <div className="profile-skills-columns">
              <div>
                <h3 className="profile-label" style={{ marginBottom: 8 }}>
                  Select Skills You Can Teach
                </h3>
                <div className="profile-checklist-box">
                  {availableSkills.map((skill) => {
                    const offeredItem = skillsForm.skillsOffered.find(
                      (item) => item.skill === skill._id
                    );
                    const isWanted = skillsForm.skillsWanted.includes(skill._id);

                    return (
                      <div key={skill._id} className="profile-check-item">
                        <label className="profile-check-label">
                          <input
                            type="checkbox"
                            checked={Boolean(offeredItem)}
                            disabled={isWanted}
                            onChange={() => toggleOfferedSkill(skill._id)}
                          />
                          <span>
                            {skill.name} ({skill.category})
                          </span>
                        </label>

                        {offeredItem && (
                          <select
                            className="profile-level-select"
                            value={offeredItem.level}
                            onChange={(e) =>
                              updateSkillLevel(skill._id, e.target.value)
                            }
                          >
                            {PROFICIENCY_LEVELS.map((level) => (
                              <option key={level} value={level}>
                                {level}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="profile-label" style={{ marginBottom: 8 }}>
                  Select Skills You Want to Learn
                </h3>
                <div className="profile-checklist-box">
                  {availableSkills.map((skill) => {
                    const isOffered = skillsForm.skillsOffered.some(
                      (item) => item.skill === skill._id
                    );

                    return (
                      <div key={skill._id} className="profile-check-item">
                        <label className="profile-check-label">
                          <input
                            type="checkbox"
                            checked={skillsForm.skillsWanted.includes(skill._id)}
                            disabled={isOffered}
                            onChange={() => toggleWantedSkill(skill._id)}
                          />
                          <span>
                            {skill.name} ({skill.category})
                          </span>
                        </label>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="profile-form-actions">
              <button
                type="submit"
                className="profile-btn-primary"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Skills"}
              </button>
              <button
                type="button"
                className="profile-btn-secondary"
                onClick={handleSkillsCancel}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      {/* ── My Availability Card ────────────────────────────────────────────── */}
      <section className="profile-card" aria-label="My Availability">
        <div className="profile-card-head">
          <div>
            <div className="profile-card-title-row">
              <h2 className="profile-card-title">My Availability</h2>
              <span className="profile-timezone-pill">
                <LuClock size={12} />
                Timezone: {availability.timezone}
              </span>
            </div>
            <p className="profile-card-sub">
              Preferred hours for 1-on-1 virtual mentoring sessions.
            </p>
          </div>

          {!editingAvailability && (
            <button
              type="button"
              className="profile-btn-secondary"
              onClick={() => setEditingAvailability(true)}
            >
              <LuCalendar size={13} />
              Edit Availability
            </button>
          )}
        </div>

        {!editingAvailability ? (
          <>
            {availability.days.length ? (
              <div className="profile-avail-grid">
                {availability.days.map((entry) => (
                  <div key={entry.day} className="profile-avail-day">
                    <div className="profile-avail-day-head">
                      <span>{entry.day}</span>
                      <span className="profile-avail-dot" />
                    </div>
                    {entry.slots.length ? (
                      entry.slots.map((slot, index) => (
                        <span key={index} className="profile-slot-pill">
                          <LuClock size={12} />
                          {slot.start} – {slot.end}
                        </span>
                      ))
                    ) : (
                      <span className="profile-empty-note">No slots set</span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="profile-empty-note">No availability added yet.</p>
            )}

            <div className="profile-info-banner">
              <LuRefreshCw size={14} />
              <span>
                Instant calendar invites are synchronized with your session
                schedule upon confirmation.
              </span>
            </div>
          </>
        ) : (
          <form onSubmit={handleAvailabilitySave} className="profile-form">
            <div className="profile-days-row">
              {WEEKDAYS.map((day) => {
                const active = availability.days.some(
                  (entry) => entry.day === day
                );
                return (
                  <label
                    key={day}
                    className={`profile-day-chip ${
                      active ? "profile-day-chip--active" : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => toggleDay(day)}
                    />
                    <span>{day}</span>
                  </label>
                );
              })}
            </div>

            {availability.days.map((entry) => (
              <div key={entry.day} className="profile-slot-editor-card">
                <strong
                  className="profile-label"
                  style={{ textTransform: "capitalize" }}
                >
                  {entry.day}
                </strong>

                {entry.slots.map((slot, index) => (
                  <div key={index} className="profile-slot-editor-row">
                    <input
                      type="time"
                      className="profile-input"
                      style={{ width: "auto" }}
                      value={slot.start}
                      onChange={(e) =>
                        updateSlot(entry.day, index, "start", e.target.value)
                      }
                      required
                    />
                    <span>to</span>
                    <input
                      type="time"
                      className="profile-input"
                      style={{ width: "auto" }}
                      value={slot.end}
                      onChange={(e) =>
                        updateSlot(entry.day, index, "end", e.target.value)
                      }
                      required
                    />
                    <button
                      type="button"
                      className="profile-btn-secondary"
                      onClick={() => removeSlot(entry.day, index)}
                    >
                      <LuTrash2 size={13} />
                      Remove
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  className="profile-btn-secondary"
                  style={{ width: "fit-content" }}
                  onClick={() => addSlot(entry.day)}
                >
                  <LuPlus size={13} />
                  Add Time Slot
                </button>
              </div>
            ))}

            <div className="profile-field" style={{ maxWidth: 280 }}>
              <label htmlFor="timezone" className="profile-label">
                Timezone
              </label>
              <select
                id="timezone"
                className="profile-select"
                value={availability.timezone}
                onChange={(e) =>
                  setAvailability({
                    ...availability,
                    timezone: e.target.value,
                  })
                }
              >
                <option value="Asia/Kolkata">Asia/Kolkata</option>
                <option value="Asia/Dubai">Asia/Dubai</option>
                <option value="Europe/London">Europe/London</option>
                <option value="America/New_York">America/New_York</option>
              </select>
            </div>

            <div className="profile-form-actions">
              <button
                type="submit"
                className="profile-btn-primary"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Availability"}
              </button>
              <button
                type="button"
                className="profile-btn-secondary"
                onClick={handleAvailabilityCancel}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      {/* ── Skill Verification Card ─────────────────────────────────────────── */}
      <section className="profile-card" aria-label="Skill Verification">
        <div className="profile-card-head">
          <div>
            <h2 className="profile-card-title">Skill Verification</h2>
            <p className="profile-card-sub">
              Submit a certificate to earn a verified badge on your skills.
            </p>
          </div>
        </div>

        <div className="profile-verif-grid">
          <form onSubmit={handleVerificationSubmit} className="profile-form">
            <div className="profile-field">
              <label htmlFor="verificationSkill" className="profile-label">
                Skill
              </label>
              <select
                id="verificationSkill"
                name="skill"
                className="profile-select"
                value={verificationForm.skill}
                onChange={handleVerificationChange}
                required
              >
                <option value="">Select a skill</option>
                {availableSkills.map((skill) => (
                  <option key={skill._id} value={skill._id}>
                    {skill.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="profile-field">
              <label htmlFor="certificateName" className="profile-label">
                Certificate Name
              </label>
              <input
                id="certificateName"
                name="certificateName"
                className="profile-input"
                value={verificationForm.certificateName}
                onChange={handleVerificationChange}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="issuingOrganization" className="profile-label">
                Issuing Organization
              </label>
              <input
                id="issuingOrganization"
                name="issuingOrganization"
                className="profile-input"
                value={verificationForm.issuingOrganization}
                onChange={handleVerificationChange}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="certificateUrl" className="profile-label">
                Certificate URL
              </label>
              <input
                id="certificateUrl"
                name="certificateUrl"
                type="url"
                className="profile-input"
                value={verificationForm.certificateUrl}
                onChange={handleVerificationChange}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="issueDate" className="profile-label">
                Issue Date
              </label>
              <input
                id="issueDate"
                name="issueDate"
                type="date"
                className="profile-input"
                value={verificationForm.issueDate}
                onChange={handleVerificationChange}
                max={todayIso}
                required
              />
            </div>

            <button
              type="submit"
              className="profile-btn-primary"
              disabled={submittingVerification}
            >
              {submittingVerification
                ? "Submitting..."
                : "Submit for Verification"}
            </button>
          </form>

          <div>
            <h3 className="profile-label" style={{ marginBottom: 12 }}>
              My Verification Requests
            </h3>
            {verifications.length === 0 ? (
              <p className="profile-empty-note">
                No verification requests submitted yet.
              </p>
            ) : (
              <div className="profile-verif-list">
                {verifications.map((verification) => (
                  <article
                    key={verification._id}
                    className="profile-verif-item"
                  >
                    <div className="profile-verif-item-head">
                      <h4 className="profile-verif-name">
                        {verification.certificateName}
                      </h4>
                      <span
                        className={`profile-verif-status profile-verif-status--${verification.status}`}
                      >
                        {verification.status}
                      </span>
                    </div>
                    <div className="profile-verif-meta">
                      <strong>Skill:</strong>{" "}
                      {verification.skill?.name || "Unknown"} ·{" "}
                      <strong>Org:</strong> {verification.issuingOrganization} ·{" "}
                      {new Date(verification.issueDate).toLocaleDateString()}
                    </div>
                    <a
                      href={verification.certificateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="profile-verif-link"
                    >
                      <span>View Certificate</span>
                      <LuExternalLink size={13} />
                    </a>
                    {verification.rejectionReason && (
                      <div className="profile-verif-meta">
                        <strong>Rejection Reason:</strong>{" "}
                        {verification.rejectionReason}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Account Security (2FA) ─────────────────────────────────────────── */}
      <section className="profile-card">
        <div className="profile-card-head">
          <div className="profile-card-title-group">
            <span className="profile-card-icon">
              <LuShieldCheck size={18} />
            </span>
            <div>
              <h2 className="profile-card-title">Account Security</h2>
              <p className="profile-card-subtitle">
                Require a 6-digit email verification code when signing in
              </p>
            </div>
          </div>
        </div>

        <div className="profile-security-row">
          <div>
            <div className="profile-security-title">
              Two-Factor Authentication (2FA)
            </div>
            <p className="profile-security-desc">
              {user?.twoFactorEnabled !== false
                ? `Enabled — a 6-digit code is sent to ${user?.email || "your email"} at sign-in.`
                : "Disabled — you sign in directly with your password or Google."}
            </p>
          </div>
          <button
            type="button"
            className={
              user?.twoFactorEnabled !== false
                ? "profile-btn-secondary"
                : "profile-btn-primary"
            }
            disabled={toggling2FA}
            onClick={async () => {
              const nextEnabled = user?.twoFactorEnabled === false;
              setToggling2FA(true);
              setError("");
              setMessage("");
              try {
                const res = await update2FASetting(nextEnabled);
                setMessage(res.message);
              } catch (err) {
                setError(
                  err.response?.data?.message ||
                    "Failed to update two-factor setting"
                );
              } finally {
                setToggling2FA(false);
              }
            }}
          >
            {toggling2FA
              ? "Updating..."
              : user?.twoFactorEnabled !== false
                ? "Disable 2FA"
                : "Enable 2FA"}
          </button>
        </div>
      </section>
    </div>
  );
}

export default ProfilePage;
