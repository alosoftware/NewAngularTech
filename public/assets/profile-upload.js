(() => {
    'use strict';

    const input = document.querySelector('#profilePhotoInput');
    const preview = document.querySelector('#photoPreview');
    const status = document.querySelector('#photoStatus');
    const submit = document.querySelector('#photoSubmit');
    if (!input || !preview || !status || !submit) return;

    const setStatus = (message, type = '') => {
        status.textContent = message;
        status.className = `photo-status ${type}`.trim();
    };

    const canvasToBlob = (canvas, type, quality) => new Promise((resolve) => {
        canvas.toBlob(resolve, type, quality);
    });

    const loadSourceImage = async (file) => {
        if ('createImageBitmap' in window) {
            const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
            return {
                image: bitmap,
                width: bitmap.width,
                height: bitmap.height,
                release: () => bitmap.close()
            };
        }

        const url = URL.createObjectURL(file);
        const image = await new Promise((resolve, reject) => {
            const element = new Image();
            element.onload = () => resolve(element);
            element.onerror = reject;
            element.src = url;
        });
        return {
            image,
            width: image.naturalWidth,
            height: image.naturalHeight,
            release: () => URL.revokeObjectURL(url)
        };
    };

    input.addEventListener('change', async () => {
        const original = input.files?.[0];
        submit.disabled = true;
        if (!original) {
            setStatus('Seleziona un’immagine da caricare.');
            return;
        }
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(original.type)) {
            input.value = '';
            setStatus('Formato non supportato. Usa JPG, PNG o WebP.', 'error');
            return;
        }

        setStatus('Ottimizzazione dell’immagine in corso…', 'processing');

        try {
            const source = await loadSourceImage(original);
            const cropSize = Math.min(source.width, source.height);
            const sourceX = (source.width - cropSize) / 2;
            const sourceY = (source.height - cropSize) / 2;
            const canvas = document.createElement('canvas');
            canvas.width = 800;
            canvas.height = 800;
            const context = canvas.getContext('2d', { alpha: false });
            if (!context) throw new Error('canvas-unavailable');
            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, 800, 800);
            context.drawImage(source.image, sourceX, sourceY, cropSize, cropSize, 0, 0, 800, 800);
            source.release();

            let type = 'image/webp';
            let blob = await canvasToBlob(canvas, type, .84);
            if (!blob) {
                type = 'image/jpeg';
                blob = await canvasToBlob(canvas, type, .86);
            }
            if (!blob) throw new Error('compression-failed');

            const extension = type === 'image/webp' ? 'webp' : 'jpg';
            const optimized = new File([blob], `profilo.${extension}`, { type, lastModified: Date.now() });
            const transfer = new DataTransfer();
            transfer.items.add(optimized);
            input.files = transfer.files;
            if (!input.files.length || input.files[0].size !== optimized.size) {
                throw new Error('file-replacement-failed');
            }

            const previewUrl = URL.createObjectURL(blob);
            const image = new Image();
            image.alt = 'Anteprima nuova foto profilo';
            image.onload = () => URL.revokeObjectURL(previewUrl);
            image.src = previewUrl;
            preview.replaceChildren(image);

            const kilobytes = Math.max(1, Math.round(blob.size / 1024));
            setStatus(`Immagine pronta · ${kilobytes} KB · 800 × 800 px`);
            submit.disabled = false;
        } catch (_) {
            input.value = '';
            setStatus('Non è stato possibile elaborare questa immagine. Prova con un altro file.', 'error');
        }
    });
})();
