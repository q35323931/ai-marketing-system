'use client';
import { useState, useEffect, useCallback } from 'react';

interface UpdateInfo {
  currentVersion: string;
  latestVersion: string;
  releaseDate: string;
  releaseNotes: string[];
  forceUpdate: boolean;
  updateLevel: 'frontend' | 'backend' | 'full';
  downloadUrl: string;
  hash: string;
  size: number;
}

interface UpdateStatus {
  checking: boolean;
  downloading: boolean;
  applying: boolean;
  progress: number;
  message: string;
}

export default function UpdateChecker() {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [status, setStatus] = useState<UpdateStatus>({
    checking: false,
    downloading: false,
    applying: false,
    progress: 0,
    message: ''
  });
  const [showModal, setShowModal] = useState(false);
  const [downloadedPath, setDownloadedPath] = useState<string>('');

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003';
  const getToken = () => localStorage.getItem('token') || '';
  const authHeadersLocal = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` };

  const checkForUpdate = useCallback(async () => {
    setStatus(prev => ({ ...prev, checking: true }));
    try {
      const res = await fetch(`${API_BASE}/api/update/check`, { headers: authHeadersLocal });
      const { data, currentVersion } = await res.json();

      if (data) {
        setUpdate(data);
        setShowModal(true);
      }
    } catch (error) {
      console.error('[UpdateChecker] Check update failed:', error);
    } finally {
      setStatus(prev => ({ ...prev, checking: false }));
    }
  }, [API_BASE]);

  useEffect(() => {
    checkForUpdate();
    const interval = setInterval(checkForUpdate, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [checkForUpdate]);

  const handleDownload = async () => {
    if (!update) return;

    setStatus({
      checking: false,
      downloading: true,
      applying: false,
      progress: 0,
      message: 'Downloading update...'
    });

    try {
      const progressInterval = setInterval(() => {
        setStatus(prev => ({
          ...prev,
          progress: Math.min(prev.progress + 5, 95)
        }));
      }, 200);

      const res = await fetch(`${API_BASE}/api/update/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          downloadUrl: update.downloadUrl,
          latestVersion: update.latestVersion,
          hash: update.hash,
          size: update.size
        })
      });

      clearInterval(progressInterval);
      const result = await res.json();

      if (result.success) {
        setDownloadedPath(result.data.filePath);
        setStatus(prev => ({
          ...prev,
          downloading: false,
          applying: true,
          progress: 100,
          message: 'Download complete, verifying file...'
        }));

        const verifyRes = await fetch(`${API_BASE}/api/update/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filePath: result.data.filePath,
            hash: update.hash
          })
        });

        const verifyResult = await verifyRes.json();

        if (!verifyResult.data.isValid) {
          setStatus(prev => ({
            ...prev,
            applying: false,
            message: 'File verification failed, please retry'
          }));
          return;
        }

        setStatus(prev => ({
          ...prev,
          message: 'Applying update...'
        }));

        const applyRes = await fetch(`${API_BASE}/api/update/apply`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filePath: result.data.filePath,
            level: update.updateLevel
          })
        });

        const applyResult = await applyRes.json();

        if (applyResult.success) {
          setStatus(prev => ({
            ...prev,
            message: 'Update successful!' + (applyResult.message || '')
          }));

          if (update.updateLevel === 'frontend') {
            setTimeout(() => window.location.reload(), 1500);
          }
        } else {
          setStatus(prev => ({
            ...prev,
            applying: false,
            message: `Update failed: ${applyResult.message || 'Unknown error'}`
          }));
        }
      } else {
        setStatus(prev => ({
          downloading: false,
          message: `Download failed: ${result.error}`,
          progress: 0,
          checking: false,
          applying: false
        }));
      }
    } catch (error) {
      setStatus({
        checking: false,
        downloading: false,
        applying: false,
        progress: 0,
        message: `Update error: ${(error as Error).message}`
      });
    }
  };

  if (!showModal || !update) return null;

  const isComplete = status.message.includes('successful');
  const isError = status.message.includes('failed') || status.message.includes('error');

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden">
        <div className={`px-6 py-4 ${isComplete ? 'bg-green-500' : isError ? 'bg-red-500' : 'bg-gradient-to-r from-blue-500 to-purple-600'}`}>
          <div className="flex items-center gap-3">
            <span className="text-3xl">{isComplete ? '✅' : isError ? '❌' : '🎉'}</span>
            <div>
              <h3 className="text-lg font-bold text-white">
                {isComplete ? 'Update Complete' : isError ? 'Update Failed' : 'New Version Available'}
              </h3>
              <p className="text-sm text-white/80">
                v{update.currentVersion} → v{update.latestVersion}
              </p>
            </div>
          </div>
        </div>

        <div className="px-6 py-4">
          {update.releaseNotes.length > 0 && (
            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700 mb-2">Update notes:</p>
              <ul className="text-sm text-gray-600 space-y-1">
                {update.releaseNotes.map((note, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-blue-500 mt-0.5">•</span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(status.downloading || status.applying) && (
            <div className="mb-4">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>{status.message}</span>
                <span>{status.progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isError ? 'bg-red-500' : isComplete ? 'bg-green-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${status.progress}%` }}
                />
              </div>
            </div>
          )}

          {status.message && !status.downloading && !status.applying && (
            <div className={`mb-4 p-3 rounded-lg text-sm ${
              isError ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'
            }`}>
              {status.message}
            </div>
          )}

          <div className="mb-4">
            <span className={`inline-block px-2 py-1 text-xs rounded-full ${
              update.updateLevel === 'full' ? 'bg-purple-100 text-purple-600' :
              update.updateLevel === 'backend' ? 'bg-orange-100 text-orange-600' :
              'bg-blue-100 text-blue-600'
            }`}>
              {update.updateLevel === 'full' ? 'Full Update' :
               update.updateLevel === 'backend' ? 'Service Update' : 'Hot Update'}
            </span>
          </div>
        </div>

        <div className="px-6 pb-4 flex gap-2">
          {!status.downloading && !status.applying && !isComplete && (
            <>
              <button
                onClick={handleDownload}
                className="flex-1 bg-blue-500 text-white py-2.5 rounded-lg hover:bg-blue-600 transition-colors font-medium"
              >
                {update.forceUpdate ? 'Required Update' : 'Update Now'}
              </button>
              {!update.forceUpdate && (
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Later
                </button>
              )}
            </>
          )}

          {(isComplete || isError) && (
            <button
              onClick={() => {
                if (update.updateLevel === 'frontend' && isComplete) {
                  window.location.reload();
                } else {
                  setShowModal(false);
                  setUpdate(null);
                }
              }}
              className="w-full py-2.5 rounded-lg transition-colors font-medium bg-blue-500 text-white hover:bg-blue-600"
            >
              {isComplete ? 'Done' : 'Close'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
