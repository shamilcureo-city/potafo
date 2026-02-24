import { useState, useEffect, useRef } from "react";
import { useAuthStore } from "../../store/auth";
import { api } from "../../services/api";

export default function MenuPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    status: string;
    message: string;
  } | null>(null);
  const user = useAuthStore((s) => s.user);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function fetch() {
      if (!user?.restaurantId) return;
      try {
        const data = await api.getMenu(user.restaurantId);
        setCategories(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, [user?.restaurantId]);

  async function handleToggle(itemId: string) {
    await api.toggleItemAvailability(itemId);
    if (user?.restaurantId) {
      const data = await api.getMenu(user.restaurantId);
      setCategories(data);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !user?.restaurantId) return;

    setUploading(true);
    setUploadResult(null);

    try {
      const result = await api.uploadMenu(user.restaurantId, file);
      setUploadResult({
        status: result.status,
        message: result.message,
      });

      // Refresh menu if extraction succeeded
      if (result.status === "success") {
        const data = await api.getMenu(user.restaurantId);
        setCategories(data);
      }
    } catch (err: any) {
      setUploadResult({
        status: "error",
        message: err.message || "Upload failed",
      });
    } finally {
      setUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  if (loading) {
    return (
      <div className="p-8 text-gray-500">Loading menu...</div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Menu Management</h1>
        <div className="flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              uploading
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : "bg-primary-600 text-white hover:bg-primary-700"
            }`}
          >
            {uploading ? "Extracting menu..." : "Upload Menu (AI)"}
          </button>
        </div>
      </div>

      {/* Upload result message */}
      {uploadResult && (
        <div
          className={`mb-6 p-4 rounded-lg text-sm ${
            uploadResult.status === "success"
              ? "bg-green-50 text-green-700 border border-green-200"
              : uploadResult.status === "error"
                ? "bg-red-50 text-red-700 border border-red-200"
                : "bg-yellow-50 text-yellow-700 border border-yellow-200"
          }`}
        >
          {uploadResult.message}
          <button
            onClick={() => setUploadResult(null)}
            className="float-right text-current opacity-50 hover:opacity-100"
          >
            x
          </button>
        </div>
      )}

      {categories.length === 0 ? (
        <div className="bg-white rounded-xl border p-12 text-center">
          <p className="text-gray-500 text-lg">No menu items yet</p>
          <p className="text-gray-400 text-sm mt-2">
            Upload a menu photo or PDF to get started with AI-assisted extraction
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {categories.map((category) => (
            <div key={category.id}>
              <h2 className="text-lg font-semibold text-gray-800 mb-3">
                {category.name}
                {category.nameMl && (
                  <span className="text-gray-400 ml-2 font-normal text-base">
                    {category.nameMl}
                  </span>
                )}
              </h2>

              <div className="bg-white rounded-xl border overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left px-6 py-3 font-medium text-gray-500">
                        Item
                      </th>
                      <th className="text-left px-6 py-3 font-medium text-gray-500">
                        Malayalam
                      </th>
                      <th className="text-left px-6 py-3 font-medium text-gray-500">
                        Price
                      </th>
                      <th className="text-left px-6 py-3 font-medium text-gray-500">
                        Variants
                      </th>
                      <th className="text-left px-6 py-3 font-medium text-gray-500">
                        Type
                      </th>
                      <th className="text-left px-6 py-3 font-medium text-gray-500">
                        Available
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {category.items?.map((item: any) => (
                      <tr key={item.id} className="border-b hover:bg-gray-50">
                        <td className="px-6 py-4 font-medium">{item.name}</td>
                        <td className="px-6 py-4 text-gray-500">
                          {item.nameMl ?? "-"}
                        </td>
                        <td className="px-6 py-4">
                          {"\u20B9"}{Number(item.price)}
                        </td>
                        <td className="px-6 py-4 text-gray-500">
                          {item.variants?.length
                            ? item.variants
                                .map(
                                  (v: any) =>
                                    `${v.name} (${v.priceAdj >= 0 ? "+" : ""}${"\u20B9"}${Number(v.priceAdj)})`
                                )
                                .join(", ")
                            : "-"}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2 py-1 rounded text-xs ${item.isVeg ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                          >
                            {item.isVeg ? "Veg" : "Non-Veg"}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleToggle(item.id)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                              item.isAvailable ? "bg-primary-600" : "bg-gray-300"
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                item.isAvailable
                                  ? "translate-x-6"
                                  : "translate-x-1"
                              }`}
                            />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
