    // Orthographic affine projection of the SAME stage used for paint, switch
    // hits, keyboard navigation, the encoder button and the exported image.
    // Camera elevation interpolates continuously between Map and Relief.
    function keyProjection(w, h, r) {
      const columns = 20.35, levels = 6.26
      const insetX = .48, insetY = .49
      const tilt = .035 * r, slope = -.235 * r
      const pitchRatio = mix(.996, .775, r)
      const depth = mix(.055, .38, r)
      const crown = mix(.015, .40, r)
      const xmax = columns + 2 * insetX, ymax = levels + 2 * insetY
      const guard = clamp(w * .009, 3, 12)
      const ux = Math.max(.5, Math.min(
        (w - guard * 2) / (xmax + Math.abs(slope) * ymax),
        (h - guard * 2) / (ymax*pitchRatio + xmax*tilt + depth + crown)
      ))
      const uy = ux * pitchRatio
      const a = w / 2 - ux * columns / 2
      const b = h / 2 - uy * levels / 2 + ux * (crown - depth) / 2
      return {ux, uy, r, columns, levels, tilt, shear:slope / pitchRatio,
        step:ux * .055, edge:ux * mix(.052,.105,r), extra:0,
        margin:ux*insetX, insetX, insetY, depth, crown,
        xy:(x,y,z=0)=>[a+ux*(x+slope*(y-levels/2)),
                        b+uy*y+ux*tilt*(x-columns/2)-z]}
    }
    function projectionShape(p, k, level, offset) {
      const {ux,uy,r}=p
      const gx=.058, gy=.064
      // The stems seat on one inclined plate. Relief exaggerates the data
      // component only; map mode retains the unchanging factory profile.
      const profile = k.y < 1 ? .45 : k.y < 2.3 ? .415 : k.y < 3.3 ? .36 : k.y < 4.3 ? .317 : .335
      const z = Math.max(.012*ux, ux*(.043+r*(profile+.34*Math.pow(level,.83))) - offset)
      const [a,b]=p.xy(k.x+gx/2,k.y+gy/2,z)
      const w=ux*(k.w-gx), h=uy*(k.h-gy)
      const corners=[[a,b],[a+w,b+w*p.tilt],[a+w+h*p.shear,b+w*p.tilt+h],[a+h*p.shear,b+h]]
      const cx=(corners[0][0]+corners[2][0])/2, cy=(corners[0][1]+corners[2][1])/2
      return {a,b,w,h,z,cx,cy,corners,p,k,level,notch:null,rad:Math.min(w,h)*.085}
    }
