import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { updateUserProfile, getUserData } from "../store/features/user/userSlice.js";

const UserProfile = () => {
  const dispatch = useDispatch();
  const { user, loading, error } = useSelector((state) => state.user);

  const [isEditing, setIsEditing] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [gender, setGender] = useState("");
  const [address, setAddress] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [previewAvatar, setPreviewAvatar] = useState("");

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || "");
      setPhoneNumber(user.phoneNumber || "");
      setGender(user.gender || "");
      setAddress(user.address || "");
      setPreviewAvatar(user.avater?.url || "https://cdn-icons-png.flaticon.com/512/219/219983.png");
    }
  }, [user]);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    setAvatarFile(file);
    setPreviewAvatar(URL.createObjectURL(file));
  };


  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("fullName", fullName);
    formData.append("phoneNumber", phoneNumber);
    formData.append("gender", gender);
    formData.append("address", address);
    if (avatarFile) formData.append("avatar", avatarFile);

    dispatch(updateUserProfile(formData));
    dispatch(getUserData());
    setIsEditing(false);
  };

  if (!user) return <div>Loading user info...</div>;

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded shadow mt-8">

      {/* Top section: Basic info + avatar */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-6">
        {/* Left: Basic info */}
        <div className="space-y-2 text-left w-full md:w-1/2">
          <h2 className="text-xl font-semibold">User Info</h2>
          <p><span className="font-medium">Name:</span> {user.fullName}</p>
          <p><span className="font-medium">Phone:</span> {user.phoneNumber}</p>
          <p><span className="font-medium">Email:</span> {user.email}</p>
        </div>

        {/* Right: Avatar */}
        <div className="w-32 h-32">
        

          <img
            src={previewAvatar}
            alt="Avatar"
            className="w-full h-full object-cover rounded-full border"
          />
        </div>
      </div>

      {/* Edit toggle */}
      <div className="text-right mt-4">
        <button
          onClick={() => setIsEditing(!isEditing)}
          className="text-blue-600 font-semibold hover:underline"
        >
          {isEditing ? "Cancel Edit" : "Edit Profile"}
        </button>
      </div>

      {/* Bottom section: Editable form */}
      {isEditing && (
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {/* Avatar upload */}
          <div>
            <label className="block font-medium mb-1">Change Profile Picture</label>
            <input type="file" accept="image/*" onChange={handleAvatarChange} />
          </div>

          <div>
            <label className="block font-medium mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full border px-3 py-2 rounded"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Phone Number</label>
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full border px-3 py-2 rounded"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Gender</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full border px-3 py-2 rounded"
            >
              <option value="">Select</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block font-medium mb-1">Address</label>
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={3}
              className="w-full border px-3 py-2 rounded"
            />
          </div>
          {/* <input type="file" accept="image/*" onChange={handleAvatarChange} /> */}

          <button
            type="submit"
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded font-semibold"
          >
            {loading ? "Saving..." : "Save Changes"}
          </button>

          {error && <p className="text-red-600">{error}</p>}
        </form>
      )}

      {/* Extra Info: Role, Status, Likes, Cart */}
      <div className="mt-10 space-y-2">
        <h3 className="text-lg font-semibold">Additional Information</h3>
        <div className="flex gap-4 flex-wrap text-sm">
          <div className="bg-green-100 text-green-700 px-4 py-2 rounded">
            ❤️ Likes: <span className="font-bold">{user.likeCount || 0}</span>
          </div>
          <div className="bg-blue-100 text-blue-700 px-4 py-2 rounded">
            🛒 Cart Items: <span className="font-bold">{user.cartInfo?.cartItemCount || 0}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
