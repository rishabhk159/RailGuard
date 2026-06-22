"""
RailGuard - Process Offline GeoJSON Tracks
Reads India.geojson from the user's desktop, filters tracks by Bihar and Nagaland
bounding boxes, and outputs them to backend/app/data/railway_tracks.json.
"""

import os
import json
import time

def main():
    start_time = time.time()
    
    # Path to India.geojson
    geojson_path = r"c:\Users\risha\Desktop\recent working\India.geojson"
    
    print(f"Opening and parsing GeoJSON from: {geojson_path}")
    if not os.path.exists(geojson_path):
        print(f"Error: File not found at {geojson_path}")
        return
        
    try:
        with open(geojson_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
    except Exception as e:
        print(f"Error loading GeoJSON: {e}")
        return
        
    print(f"Successfully loaded GeoJSON in {time.time() - start_time:.2f} seconds.")
    
    features = data.get('features', [])
    print(f"Total features in dataset: {len(features)}")
    
    # State bounding boxes for filtering
    # Bihar: Lat [24.0, 27.6], Lon [83.0, 88.5]
    # Nagaland: Lat [25.0, 27.2], Lon [93.1, 95.3]
    
    filtered_tracks = []
    bihar_segments = 0
    nagaland_segments = 0
    
    for feature in features:
        props = feature.get('properties', {})
        geom = feature.get('geometry', {})
        
        # Only extract railway tracks
        if props.get('railway') != 'rail':
            continue
            
        geom_type = geom.get('type')
        lines = []
        if geom_type == 'LineString':
            lines = [geom.get('coordinates', [])]
        elif geom_type == 'MultiLineString':
            lines = geom.get('coordinates', [])
            
        for line in lines:
            if not line:
                continue
                
            # Check bounding boxes to determine which state this segment belongs to
            is_bihar = False
            is_nagaland = False
            
            # Flip coordinates to (lat, lon) format for project database
            coords = []
            for lon, lat in line:
                coords.append((lat, lon))
                if 24.0 <= lat <= 27.6 and 83.0 <= lon <= 88.5:
                    is_bihar = True
                if 25.0 <= lat <= 27.2 and 93.1 <= lon <= 95.3:
                    is_nagaland = True
            
            if is_bihar or is_nagaland:
                state_name = "Bihar" if is_bihar else "Nagaland"
                track_name = props.get('name', props.get('ref', f"{state_name} Line"))
                
                filtered_tracks.append({
                    'name': track_name,
                    'coords': coords,
                    'state': state_name
                })
                
                if is_bihar:
                    bihar_segments += 1
                else:
                    nagaland_segments += 1
                    
    total_points = sum(len(t['coords']) for t in filtered_tracks)
    print(f"\nFiltering Summary:")
    print(f"  - Bihar segments extracted: {bihar_segments}")
    print(f"  - Nagaland segments extracted: {nagaland_segments}")
    print(f"  - Total segments: {len(filtered_tracks)}")
    print(f"  - Total coordinate points: {total_points}")
    
    # Save the output to app/data/railway_tracks.json
    output_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'app', 'data')
    os.makedirs(output_dir, exist_ok=True)
    
    output_path = os.path.join(output_dir, 'railway_tracks.json')
    print(f"Saving filtered tracks to {output_path}...")
    
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(filtered_tracks, f, indent=2)
        
    print(f"Processing completed in {time.time() - start_time:.2f} seconds.")

if __name__ == "__main__":
    main()
