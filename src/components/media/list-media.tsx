import { useMemo, useRef, useState } from "react";
import { useListMedia, useMediaPathRoot } from "@/hooks/actions/useMedia";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/axios";
import PanelPopup from "@/components/popup/panel-popup";
import CommonDeletePopup from "@/components/common/common-delete-popup";
import { QUERY_KEYS } from "@/hooks/actions/query-keys";
import { CONFIG } from "@/config-global";
import { useTranslate } from "@/locales";
import clsx from "clsx";
import {
    Folder,
    FolderPlus,
    Home,
    Image as ImageIcon,
    Pencil,
    Search,
    Trash2,
    Upload,
} from "lucide-react";

const IMAGE_EXTENSIONS = [
    "jpg",
    "jpeg",
    "png",
    "webp",
    "gif",
    "svg",
    "bmp",
    "avif",
];

interface Props {
    onSelect: (item: { name: string; path: string }) => void;
}

const ListMedia = ({ onSelect }: Props) => {
    const { t } = useTranslate("tourcustomize");
    const [currentPath, setCurrentPath] = useState("/");
    const [searchText, setSearchText] = useState("");
    const [selectedImage, setSelectedImage] = useState<{ name: string; path: string } | null>(null);
    const [folderModalOpen, setFolderModalOpen] = useState(false);
    const [folderNameInput, setFolderNameInput] = useState("");
    const [renameTarget, setRenameTarget] = useState<{ fileName: string; path: string } | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

    const pathRoot = useMediaPathRoot();
    const { mediaData, mediaLoading } = useListMedia(currentPath);
    const queryClient = useQueryClient();
    const inputRef = useRef<HTMLInputElement>(null);

    const invalidateMedia = () => {
        queryClient.invalidateQueries({
            queryKey: [QUERY_KEYS.MEDIA.LIST_MEDIA],
        });
    };

    const folders = useMemo(() => {
        const list = mediaData?.folder || [];
        const keyword = searchText.trim().toLowerCase();
        if (!keyword) return list;
        return list.filter((item: any) => item?.name?.toLowerCase().includes(keyword));
    }, [mediaData, searchText]);

    const imageFiles = useMemo(() => {
        const files = mediaData?.file || [];
        const keyword = searchText.trim().toLowerCase();

        return files.filter((item: any) => {
            const fileName = item?.name?.toLowerCase() || "";
            const isImg = IMAGE_EXTENSIONS.some((ext) => fileName.endsWith(`.${ext}`));
            if (!isImg) return false;
            return !keyword || fileName.includes(keyword);
        });
    }, [mediaData, searchText]);

    const { mutate: uploadFilesMediaApi, isPending: isUploading } = useMutation({
        mutationFn: (body: FormData) => uploadFilesMedia(body, pathRoot, currentPath),
        onSuccess: () => {
            if (inputRef.current) inputRef.current.value = "";
            invalidateMedia();
        },
    });

    const { mutate: addFolderApi, isPending: isCreatingFolder } = useMutation({
        mutationFn: (newName: string) => {
            const formattedName = newName.endsWith("/") ? newName : `${newName}/`;
            return apiClient.post("system/AddFolderMedia", {
                pathRoot,
                path: currentPath || "/",
                newName: formattedName,
            });
        },
        onSuccess: () => {
            setFolderModalOpen(false);
            setFolderNameInput("");
            invalidateMedia();
        },
    });

    const { mutate: renameMediaApi, isPending: isRenaming } = useMutation({
        mutationFn: (payload: { fileName: string; newName: string }) =>
            apiClient.post("system/UpdRenameFolderOrFileMedia", {
                pathRoot,
                path: currentPath || null,
                fileName: payload.fileName,
                newName: payload.newName,
            }),
        onSuccess: () => {
            setRenameTarget(null);
            setFolderNameInput("");
            invalidateMedia();
        },
    });

    const { mutate: deleteMediaApi, isPending: isDeleting } = useMutation({
        mutationFn: (fileName: string) =>
            apiClient.post("system/DelFolderOrFileMedia", {
                pathRoot,
                path: currentPath.replace(/^\/+/, ""),
                fileName,
            }),
        onSuccess: (_, deletedName) => {
            if (selectedImage?.name === deletedName) {
                setSelectedImage(null);
            }
            setDeleteTarget(null);
            invalidateMedia();
        },
    });

    const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        const formData = new FormData();
        Array.from(files).forEach((file) => {
            formData.append(file.name, file);
        });

        uploadFilesMediaApi(formData);
    };

    const getImageUrl = (path: string) => {
        if (path.startsWith("http://") || path.startsWith("https://")) return path;
        return `${CONFIG.serverUrlSP}${path.replace(/^\//, "")}`;
    };

    const breadcrumbs = useMemo(
        () => currentPath.split("/").filter(Boolean),
        [currentPath]
    );

    const handleSaveFolderOrRename = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = folderNameInput.trim();
        if (!trimmed) return;

        if (renameTarget) {
            renameMediaApi({ fileName: renameTarget.fileName, newName: trimmed });
        } else {
            addFolderApi(trimmed);
        }
    };

    return (
        <div className="space-y-3">
            {/* Toolbar giống hệ thống cũ: Upload + Tạo thư mục */}
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={isUploading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#004b91] hover:bg-[#003d75] text-white text-sm rounded cursor-pointer disabled:opacity-60"
                    title={t("uploadImage")}
                >
                    <Upload size={15} />
                    <ImageIcon size={15} />
                    {isUploading && <span className="text-xs ml-1">{t("uploading")}</span>}
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setRenameTarget(null);
                        setFolderNameInput("");
                        setFolderModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-700 text-sm rounded cursor-pointer"
                    title={t("createFolder")}
                >
                    <FolderPlus size={16} />
                </button>

                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    onChange={handleUploadImage}
                />
            </div>

            {/* Breadcrumb + Search */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center flex-wrap gap-1.5 text-xs">
                    <button
                        type="button"
                        onClick={() => {
                            setCurrentPath("/");
                            setSelectedImage(null);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#137b84] text-white rounded cursor-pointer hover:opacity-90"
                    >
                        <Home size={14} />
                    </button>

                    {breadcrumbs.map((segment, index) => {
                        const targetPath = breadcrumbs.slice(0, index + 1).join("/");
                        return (
                            <button
                                key={targetPath}
                                type="button"
                                onClick={() => {
                                    setCurrentPath(targetPath);
                                    setSelectedImage(null);
                                }}
                                className="px-3 py-1.5 bg-[#137b84] text-white rounded cursor-pointer hover:opacity-90"
                            >
                                {segment}
                            </button>
                        );
                    })}
                </div>

                <div className="relative w-full sm:w-64">
                    <input
                        type="text"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        placeholder={t("searchFileOrFolder")}
                        className="w-full h-9 pl-3 pr-9 border border-gray-300 rounded text-sm outline-none focus:border-[#2566b0]"
                    />
                    <Search
                        size={15}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                    />
                </div>
            </div>

            {/* Popup tạo thư mục / đổi tên giống hệ thống cũ */}
            <PanelPopup
                open={folderModalOpen}
                onClose={() => {
                    setFolderModalOpen(false);
                    setRenameTarget(null);
                    setFolderNameInput("");
                }}
                title={renameTarget ? t("rename") : t("createFolder")}
                className="w-[460px]"
            >
                <form onSubmit={handleSaveFolderOrRename} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            {renameTarget ? t("name") : t("folderName")}{" "}
                            <span className="text-red-500">*</span>
                        </label>
                        <input
                            autoFocus
                            type="text"
                            required
                            value={folderNameInput}
                            onChange={(e) => setFolderNameInput(e.target.value)}
                            className="w-full h-10 px-3 bg-white border border-gray-300 rounded-md text-sm outline-none focus:border-[#004b91]"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isCreatingFolder || isRenaming || !folderNameInput.trim()}
                        className="px-5 py-2 bg-[#004b91] hover:bg-[#003d75] text-white text-sm font-medium rounded cursor-pointer disabled:opacity-50"
                    >
                        {isCreatingFolder || isRenaming ? t("saving") : t("save")}
                    </button>
                </form>
            </PanelPopup>

            {/* Popup xác nhận xóa dùng chung */}
            <CommonDeletePopup
                open={Boolean(deleteTarget)}
                message={
                    <>
                        {t("confirmDeleteMediaPrefix")}{" "}
                        <span className="font-semibold text-slate-800">"{deleteTarget}"</span>
                    </>
                }
                isPending={isDeleting}
                onClose={() => setDeleteTarget(null)}
                onConfirm={() => {
                    if (deleteTarget) {
                        deleteMediaApi(deleteTarget);
                    }
                }}
            />

            {/* Danh sách Folder + File */}
            <div className="min-h-[280px] max-h-[450px] overflow-y-auto border-t border-gray-100 pt-3">
                {mediaLoading ? (
                    <div className="py-16 text-center text-sm text-gray-400">{t("loading")}</div>
                ) : folders.length === 0 && imageFiles.length === 0 ? (
                    <div className="py-16 text-center text-sm text-gray-400">{t("noImages")}</div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                        {/* Folders */}
                        {folders.map((folder: any) => (
                            <div
                                key={folder.path || folder.name}
                                onDoubleClick={() => {
                                    setCurrentPath(folder.path || folder.name);
                                    setSelectedImage(null);
                                }}
                                onClick={() => {
                                    setCurrentPath(folder.path || folder.name);
                                    setSelectedImage(null);
                                }}
                                className="flex items-start gap-2.5 p-2 rounded border border-slate-200 hover:border-[#2566b0] cursor-pointer transition bg-white"
                            >
                                <div className="w-16 h-16 shrink-0 border border-gray-100 flex items-center justify-center bg-gray-50 rounded">
                                    <Folder size={40} className="text-[#ebba16] fill-[#ebba16]" />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-medium text-gray-800 break-all line-clamp-2">
                                        {folder.name}
                                    </p>
                                    <div
                                        className="flex items-center gap-2 mt-2 text-[#2566b0]"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <button
                                            type="button"
                                            title={t("rename")}
                                            onClick={() => {
                                                setRenameTarget({ fileName: folder.name, path: folder.path });
                                                setFolderNameInput(folder.name);
                                                setFolderModalOpen(true);
                                            }}
                                            className="hover:text-[#003d75] cursor-pointer"
                                        >
                                            <Pencil size={13} />
                                        </button>
                                        <button
                                            type="button"
                                            title={t("delete")}
                                            onClick={() => setDeleteTarget(folder.name)}
                                            className="hover:text-red-600 cursor-pointer"
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {/* Image Files */}
                        {imageFiles.map((item: any, index: number) => {
                            const isActive = selectedImage?.path === item.path;

                            return (
                                <div
                                    key={item.path || index}
                                    onClick={() => setSelectedImage(item)}
                                    onDoubleClick={() => onSelect(item)}
                                    className={clsx(
                                        "relative flex items-start gap-2.5 p-2 rounded border cursor-pointer transition-all",
                                        isActive
                                            ? "border-[#2566b0] ring-2 ring-[#2566b0] bg-blue-50"
                                            : "border-slate-200 hover:border-[#2566b0] bg-white"
                                    )}
                                >
                                    <input
                                        type="checkbox"
                                        checked={isActive}
                                        onChange={() => setSelectedImage(item)}
                                        onClick={(e) => e.stopPropagation()}
                                        className="absolute top-1.5 left-1.5 cursor-pointer"
                                    />

                                    <div className="w-16 h-16 shrink-0 border border-gray-100 bg-gray-50 rounded overflow-hidden flex items-center justify-center">
                                        <img
                                            src={getImageUrl(item.path)}
                                            alt={item.name}
                                            className="w-full h-full object-contain"
                                        />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <p
                                            title={item.name}
                                            className="text-xs text-gray-800 break-all line-clamp-2"
                                        >
                                            {item.name}
                                        </p>

                                        <div
                                            className="flex items-center gap-2 mt-2 text-[#2566b0]"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <button
                                                type="button"
                                                title={t("rename")}
                                                onClick={() => {
                                                    setRenameTarget({ fileName: item.name, path: item.path });
                                                    setFolderNameInput(item.name);
                                                    setFolderModalOpen(true);
                                                }}
                                                className="hover:text-[#003d75] cursor-pointer"
                                            >
                                                <Pencil size={13} />
                                            </button>
                                            <button
                                                type="button"
                                                title={t("delete")}
                                                onClick={() => setDeleteTarget(item.name)}
                                                className="hover:text-red-600 cursor-pointer"
                                            >
                                                <Trash2 size={13} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {selectedImage && (
                <div className="flex justify-end pt-3 border-t border-gray-100">
                    <button
                        type="button"
                        onClick={() => onSelect(selectedImage)}
                        className="px-5 py-2 rounded bg-[#2566b0] hover:bg-[#1d4f87] text-white text-sm cursor-pointer"
                    >
                        {t("select")}
                    </button>
                </div>
            )}
        </div>
    );
};

export default ListMedia;

const uploadFilesMedia = async (
    body: FormData,
    pathRoot: string,
    currentPath = ""
) => {
    const cleanSubPath = currentPath.replace(/^\/+/, "");
    const targetPath = cleanSubPath ? `${pathRoot}/${cleanSubPath}` : `${pathRoot}/`;

    const res = await apiClient.post(
        `system/UploadFiles?path=${encodeURIComponent(targetPath)}`,
        body,
        {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        }
    );

    return res.data;
};
