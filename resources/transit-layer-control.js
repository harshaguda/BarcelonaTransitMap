'use strict';

(function () {
    var STORAGE_KEY = 'transitLayerVisibility';

    function safeLabel(layer) {
        var popTitle = layer.get('popuplayertitle');
        if (typeof popTitle === 'string' && popTitle.trim().length) {
            return popTitle.trim();
        }
        var title = layer.get('title');
        if (typeof title === 'string') {
            return title.replace(/<[^>]*>/g, '').trim();
        }
        return layer.get('name') || 'Layer';
    }

    function loadState() {
        try {
            var stored = localStorage.getItem(STORAGE_KEY);
            if (!stored) {
                return {};
            }
            var parsed = JSON.parse(stored);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                return parsed;
            }
        } catch (err) {
            console.warn('Transit layer control: unable to read storage.', err);
        }
        return {};
    }

    function saveState(state) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (err) {
            console.warn('Transit layer control: unable to persist state.', err);
        }
    }

    function applyVisibility(layers, state) {
        layers.forEach(function (entry) {
            var visible = state.hasOwnProperty(entry.key) ? !!state[entry.key] : entry.layer.getVisible();
            entry.layer.setVisible(visible);
            entry.checkbox.checked = visible;
        });
    }

    function buildControl(mapInstance, group) {
        var targetContainer = document.getElementById('top-right-container');
        var element = document.createElement('div');
        element.className = 'ol-unselectable ol-control transit-layer-control';

        var heading = document.createElement('h3');
        heading.textContent = 'Transit layers';
        element.appendChild(heading);

        var actionBar = document.createElement('div');
        actionBar.className = 'transit-actions';
        element.appendChild(actionBar);

        var listElement = document.createElement('ul');
        element.appendChild(listElement);

        var layers = group.getLayers().getArray().map(function (layer) {
            var key = safeLabel(layer);
            var listItem = document.createElement('li');
            var label = document.createElement('label');
            var checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = key;

            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(key));
            listItem.appendChild(label);
            listElement.appendChild(listItem);

            return { key: key, layer: layer, checkbox: checkbox };
        });

        var state = loadState();
        applyVisibility(layers, state);

        function updateFromCheckbox(entry) {
            entry.layer.setVisible(entry.checkbox.checked);
            state[entry.key] = entry.checkbox.checked;
            saveState(state);
        }

        layers.forEach(function (entry) {
            entry.checkbox.addEventListener('change', function () {
                updateFromCheckbox(entry);
            });
        });

        function bulkToggle(visible) {
            layers.forEach(function (entry) {
                entry.checkbox.checked = visible;
                entry.layer.setVisible(visible);
                state[entry.key] = visible;
            });
            saveState(state);
        }

        var selectAllButton = document.createElement('button');
        selectAllButton.type = 'button';
        selectAllButton.textContent = 'Select all';
        selectAllButton.addEventListener('click', function () {
            bulkToggle(true);
        });

        var selectNoneButton = document.createElement('button');
        selectNoneButton.type = 'button';
        selectNoneButton.textContent = 'Select none';
        selectNoneButton.addEventListener('click', function () {
            bulkToggle(false);
        });

        actionBar.appendChild(selectAllButton);
        actionBar.appendChild(selectNoneButton);

        var control = new ol.control.Control({
            element: element,
            target: targetContainer || undefined
        });
        mapInstance.addControl(control);
    }

    function init() {
        if (typeof ol === 'undefined' || !ol.control || !ol.control.Control) {
            console.warn('Transit layer control: OpenLayers not available.');
            return;
        }
        if (typeof map === 'undefined' || !(map instanceof ol.Map)) {
            console.warn('Transit layer control: map instance not found.');
            return;
        }
        if (typeof group_metro === 'undefined') {
            console.warn('Transit layer control: metro group not found.');
            return;
        }
        buildControl(map, group_metro);
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        setTimeout(init, 0);
    } else {
        window.addEventListener('DOMContentLoaded', init);
    }
})();
