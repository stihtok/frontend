import "./Like.css";
import { db } from "../../db";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import ky from "ky";

function Like({ id: stihId, stih, children, initiallyLiked = false }) {
    const saved = useLiveQuery(
        () => db.likes.get({ stihId }).then(row => row ?? null),
        [stihId]
    );
    const [isSaving, setIsSaving] = useState(false);
    const liked = saved === undefined ? initiallyLiked : Boolean(saved);

    useEffect(() => {
        if (saved && !saved.stih && stih) {
            db.likes.update(saved.id, {
                stih,
                likedAt: saved.likedAt || Date.now(),
            }).catch(error => console.error("Не удалось обновить сохранённое стихотворение", error));
        }
    }, [saved, stih]);

    async function updateLike(checked) {
        setIsSaving(true);
        try {
            const changed = await db.transaction("rw", db.likes, async () => {
                const row = await db.likes.get({ stihId });
                if (checked === Boolean(row)) return false;

                if (checked) {
                    await db.likes.add({ stihId, stih, likedAt: Date.now() });
                } else {
                    await db.likes.delete(row.id);
                }
                return true;
            });

            if (changed) {
                const action = checked ? "like" : "dislike";
                ky.get(`/api/stih/${stihId}/${action}`, { timeout: 20000 })
                    .catch(error => console.error("Не удалось отправить изменение уголка", error));
            }
        } catch (error) {
            console.error("Не удалось изменить уголок", error);
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <div className="like-root">
            {liked && children}
            <input type="checkbox" checked={liked} disabled={saved === undefined || isSaving}
                autoComplete="off" aria-label="В избранном" onChange={event => updateLike(event.target.checked)} />
            <div className="like-triangle"><div className="like-triangle-inner"></div></div>
        </div>
    );
}

export default Like;
