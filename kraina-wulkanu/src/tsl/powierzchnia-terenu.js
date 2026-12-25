/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec3, float, vec4, vec2, If, add, mul, normalize, sign, sqrt, abs, max, sub, dot, select, smoothstep, step, mix, length, fract, clamp, pow } from 'three/tsl';
import { uPix, uO, hL, uMk, uD_s, uTm, uLn_l, uLk, uK_s, uKs, uBo } from '../dane.js';
import { nmap, hgt, nrmOf, inn, iu, dune, VO } from './teren.js';
import { osM, oGZ, osH, roJ, lwJ, blR, gzR, oLW, blW, lwF, osS, osG } from './osobliwosci.js';
import { gd, gn } from './kafelki.js';
import { mat_ } from './materialy.js';
import { fb, vn } from './szum.js';
import { lavaAt, lavaDir, bb, LO, LS, sunSh, plumeSh, lavaGlow } from './swiatlo.js';
import { sunT, irr, PI } from './atmosfera.js';



export const terenF = /*@__PURE__*/ Fn( ( [ vP, vL ] ) => {

	const P = vec3( vP ).toVar();
	const fp = float( vL.mul( uPix ) ).toVar();
	const nm = vec4( nmap( P.xy ) ).toVar();
	const om = float( osM( P.xy ) ).toVar();
	const ro = vec3( 1e3, 1., 0. ).toVar(), lw = vec3( 1e3, 1., 0. ).toVar();
	const bl = vec2( 0. ).toVar(), gd = vec2( P.xy.sub( oGZ ) ).toVar();
	const gr = float( 1e3 ).toVar(), bz = float( P.z ).toVar();

	If( om.greaterThan( 0. ), () => {

		bz.assign( hgt( P.xy, 0. ) );
		const n0 = vec3( nrmOf( nm ) ).toVar();
		const g0 = vec2( n0.xy.negate().div( n0.z ) ).toVar();
		const e = float( add( .22, fp.mul( .6 ) ) ).toVar();
		const gn = vec2( vec2( osH( P.xy.add( vec2( e, 0. ) ), bz.add( g0.x.mul( e ) ) ).sub( osH( P.xy.sub( vec2( e, 0. ) ), bz.sub( g0.x.mul( e ) ) ) ), osH( P.xy.add( vec2( 0., e ) ), bz.add( g0.y.mul( e ) ) ).sub( osH( P.xy.sub( vec2( 0., e ) ), bz.sub( g0.y.mul( e ) ) ) ) ).div( mul( 2., e ) ) ).toVar();
		const nn = vec3( normalize( vec3( gn.negate(), 1. ) ) ).toVar();
		nm.assign( vec4( sign( nn.xy ).mul( sqrt( abs( nn.xy ) ) ).mul( .5 ).add( .5 ), nm.b, nm.a ) );
		ro.assign( roJ( P.xy ) );
		lw.assign( lwJ( P.xy ) );
		bl.assign( blR( P.xy ) );
		gr.assign( gzR( gd ) );

	} );

	const m = mat_( P, nm, fp ).toVar();
	const v = vec3( normalize( uO.sub( P ) ) ).toVar();
	m.get( 'n' ).assign( normalize( m.get( 'n' ).add( v.mul( max( 0., sub( .12, dot( m.get( 'n' ), v ) ) ) ) ) ) );
	const wl = float( select( inn( P.xy ).greaterThan( .5 ), hL( iu( P.xy ) ), 400. ) ).toVar();
	const wt = float( sub( 1., smoothstep( .2, 2.2, P.z.sub( wl ) ) ).mul( step( 401., wl ) ) ).toVar();
	const un = float( smoothstep( .3, - .5, P.z.sub( wl ) ).mul( step( 401., wl ) ) ).toVar();
	m.get( 'a' ).mulAssign( mix( 1., .42, wt.mul( sub( 1., m.get( 'snow' ) ) ) ) );
	const pd = float( 0. ).toVar();

	If( uMk.greaterThan( .01 ), () => {

		const n0 = vec3( nrmOf( nm ) ).toVar();
		const s0 = float( length( n0.xy ).div( n0.z ) ).toVar();
		pd.assign( smoothstep( .055, .012, s0 ).mul( smoothstep( .55, .64, fb( P.xy.div( 31. ) ).mul( .6 ).add( fb( P.xy.div( 7. ) ).mul( .4 ).mul( sub( 1., smoothstep( .5, 3., fp ) ) ) ).add( mul( .2, smoothstep( .5, 3., fp ) ) ).add( mul( .16, uMk.sub( .6 ) ) ) ) ).mul( smoothstep( .35, .8, uMk ) ).mul( sub( 1., smoothstep( .02, .2, dune( P.xy ) ) ) ) );
		pd.mulAssign( sub( 1., m.get( 'snow' ) ) );
		m.get( 'a' ).mulAssign( mix( 1., .56, uMk.mul( sub( 1., m.get( 'snow' ) ) ).mul( sub( 1., mul( .5, smoothstep( .3, .9, s0 ) ) ) ) ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), m.get( 'a' ).mul( .55 ), pd ) );
		m.get( 'wet' ).assign( max( m.get( 'wet' ), max( pd, mul( .35, uMk ).mul( sub( 1., m.get( 'snow' ) ) ) ) ) );
		m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), vec3( 0., 0., 1. ), pd.mul( .96 ) ) ) );

	} );

	If( un.greaterThan( 0. ), () => {

		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .16, .155, .13 ).mul( add( .6, mul( .8, uD_s( P.xy.div( 3.1 ), 1. ).a ) ) ), un.mul( .7 ) ) );

	} );

	If( om.greaterThan( 0. ), () => {

		const d9 = float( sub( 1., smoothstep( .03, .2, fp ) ) ).toVar();
		const t0 = vec4( uD_s( P.xy.div( 2.3 ), 1. ) ).toVar(), t1 = vec4( uD_s( P.xy.div( 13. ), 0. ) ).toVar();

		If( gr.lessThan( 60. ), () => {

			const dp = float( sub( 791.46, P.z ) ).toVar();
			const sc = float( smoothstep( 35.5, 33., gr ) ).toVar();
			const b = float( fract( P.z.div( 6.7 ).add( mul( .9, t1.b ) ).add( mul( 1.1, vn( gd.mul( .045 ) ) ) ).add( mul( .35, vn( gd.mul( .17 ) ) ) ) ) ).toVar();
			const wl = vec3( mix( vec3( .40, .285, .18 ), vec3( .27, .175, .115 ), smoothstep( .35, .6, b ).mul( smoothstep( 1., .85, b ) ) ).mul( add( .55, mul( .9, t1.b ) ) ) ).toVar();
			const fl = float( smoothstep( 32., 25., gr ) ).toVar();
			wl.assign( mix( wl, vec3( .16, .135, .12 ).mul( add( .5, t0.a ) ), fl.mul( .8 ) ) );
			wl.assign( mix( wl, vec3( .035, .03, .028 ), fl.mul( smoothstep( .35, .7, vn( gd.mul( .21 ).add( 5. ) ).add( mul( .3, t0.b.sub( .5 ) ) ) ) ) ) );
			m.get( 'a' ).assign( mix( m.get( 'a' ), wl, sc ) );
			m.get( 'a' ).assign( mix( m.get( 'a' ), m.get( 'a' ).mul( vec3( .80, .74, .70 ) ), smoothstep( 48., 36., gr ).mul( sub( 1., sc ) ).mul( .6 ) ) );
			m.get( 'snow' ).mulAssign( smoothstep( 36., 58., gr ) );

		} );

		If( lw.x.sub( lw.y ).lessThan( 60. ), () => {

			const e = float( lw.x.sub( lw.y ) ).toVar();
			const k = float( smoothstep( 34., 9., e.add( mul( 16., t1.b.sub( .5 ) ) ) ) ).toVar();
			const c = vec3( mix( vec3( .040, .036, .035 ), vec3( .115, .055, .036 ), smoothstep( .40, .70, vn( P.xy.sub( oLW ).mul( .07 ) ).add( mul( .35, t1.b.sub( .5 ) ) ) ) ).mul( add( .6, mul( .8, t0.a ) ) ) ).toVar();
			const b = float( fract( P.z.div( 4.6 ).add( mul( 1.2, t1.b ) ).add( mul( .9, vn( P.xy.sub( oLW ).mul( .06 ) ) ) ) ) ).toVar();
			c.mulAssign( mix( 1., add( .55, mul( .7, b ) ), smoothstep( 8., 4., e ) ) );
			m.get( 'a' ).assign( mix( m.get( 'a' ), c, k.mul( .92 ) ) );
			m.get( 'snow' ).mulAssign( smoothstep( 12., 45., e ) );
			m.get( 'wet' ).mulAssign( sub( 1., k ) );

		} );

		If( ro.x.sub( ro.y ).lessThan( 40. ), () => {

			const e = float( ro.x.sub( ro.y ) ).toVar();
			const k = float( smoothstep( 11., 1., e.add( mul( 7., t1.b.sub( .5 ) ) ).add( mul( 3., t0.b.sub( .5 ) ) ) ) ).toVar();
			const kc = vec4( mix( vec4( .5 ), uD_s( P.xy.div( 3.7 ), 4. ), sub( 1., smoothstep( .02, .1, fp ) ) ) ).toVar();
			m.get( 'a' ).assign( mix( m.get( 'a' ), mix( vec3( .052, .044, .038 ), vec3( .020, .017, .015 ), smoothstep( 5., .5, e ) ).mul( add( .7, mul( .6, t0.a ) ) ).mul( sub( 1., mul( .5, smoothstep( .5, .9, kc.b ) ) ) ), k ) );
			m.get( 'wet' ).assign( max( m.get( 'wet' ), k.mul( .55 ).mul( smoothstep( 6., 1., e ) ) ) );
			m.get( 'snow' ).mulAssign( mix( 1., .55, k ) );

		} );

		If( bl.y.greaterThan( 0. ), () => {

			const g = float( bl.x.sub( blW() ) ).toVar();
			const k = float( bl.y ).toVar();
			const kc = vec4( mix( vec4( .5, .5, .35, .5 ), uD_s( P.xy.div( 1.9 ), 4. ), sub( 1., smoothstep( .012, .06, fp ) ) ) ).toVar();
			const su = float( smoothstep( .10, .34, g.add( mul( .10, t1.b.sub( .5 ) ) ) ).mul( sub( 1., mul( .8, uMk ) ) ) ).toVar();
			const wt_ = float( smoothstep( .17, .02, g ) ).toVar();
			const md = vec3( mix( vec3( .150, .108, .070 ), vec3( .350, .275, .195 ), su ).mul( add( .78, mul( .44, t0.a ) ) ) ).toVar();
			md.mulAssign( sub( 1., mul( .62, su ).mul( smoothstep( .45, .9, kc.b ) ) ) );
			m.get( 'a' ).assign( mix( m.get( 'a' ), md, k ) );
			m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), normalize( vec3( nrmOf( nm ).xy.add( kc.rg.mul( 2. ).sub( 1. ).mul( .5 ).mul( su ) ).add( t0.rg.mul( 2. ).sub( 1. ).mul( .28 ).mul( sub( 1., su ) ).mul( d9 ) ), 1. ) ), k ) ) );
			m.get( 'wet' ).assign( max( m.get( 'wet' ).mul( sub( 1., k.mul( su ) ) ), k.mul( sub( 1., su ) ).mul( mix( .5, .95, wt_ ) ) ) );
			m.get( 'snow' ).mulAssign( mix( 1., .35, k.mul( smoothstep( .2, 0., g ) ) ) );

		} );

	} );

	const lv = vec4( lavaAt( P.xy ) ).toVar();
	const lc = float( smoothstep( .25, .7, lv.x.add( mul( .25, uD_s( P.xy.div( 31. ), 0. ).b.sub( .5 ) ) ) ) ).toVar();
	const em = vec3( 0. ).toVar();
	const R = float( length( P.xy.sub( VO ) ) ).toVar();

	If( lc.greaterThan( 0. ), () => {

		const dr = vec2( lavaDir( P.xy ) ).toVar();
		const sp = float( mix( 1.6, 3.2, lv.y ) ).toVar();
		const t = float( uTm.mul( .05 ) ).toVar();
		const k0 = float( fract( t ) ).toVar(), k1 = float( fract( t.add( .5 ) ) ).toVar();
		const q0 = vec2( P.xy.sub( dr.mul( sp ).mul( 20. ).mul( k0 ) ) ).toVar(), q1 = vec2( P.xy.sub( dr.mul( sp ).mul( 20. ).mul( k1 ) ).add( 17. ) ).toVar();
		const w = float( abs( k0.mul( 2. ).sub( 1. ) ) ).toVar();
		const c0 = vec3( uD_s( q0.div( 52. ), 2. ).rgb.mul( 1. ) ).toVar(), c1 = vec3( uD_s( q1.div( 52. ), 2. ).rgb ).toVar(), e0 = vec3( uD_s( q0.div( 11. ), 2. ).rgb ).toVar(), e1 = vec3( uD_s( q1.div( 11. ), 2. ).rgb ).toVar();
		const c = vec3( mix( c0, c1, w ) ).toVar(), e = vec3( mix( e0, e1, w ) ).toVar();
		const cr = float( c.b.mul( .45 ).add( e.b.mul( .25 ) ).add( mul( .30, mix( uD_s( q0.div( 170. ), 2. ).b, uD_s( q1.div( 170. ), 2. ).b, w ) ) ) ).toVar();
		const ed = float( smoothstep( .35, 1., lv.x ) ).toVar();
		const hot = float( lv.z.mul( mix( .72, 1.12, lv.y ) ).mul( mix( .55, 1., ed ) ) ).toVar();
		const crust = float( smoothstep( .42, .80, cr.sub( mul( .05, uMk ) ).add( hot.sub( .80 ).mul( .70 ) ).add( mul( .10, lv.y.sub( .5 ) ) ) ) ).toVar();
		const T = float( mix( .20, 1.0, crust ).mul( hot ) ).toVar();
		T.assign( mix( T, hot.mul( .62 ), smoothstep( 2., 26., fp ).mul( .55 ) ) );
		const Lm = vec3( bb( T ).mul( 1.15 ) ).toVar();
		em.assign( Lm.mul( lc ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .028, .026, .026 ), lc ) );
		const sl = vec2( mix( uD_s( q0.div( 52. ), 2. ).rg, uD_s( q1.div( 52. ), 2. ).rg, w ).mul( 2. ).sub( 1. ).mul( .8 ) ).toVar();
		m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), normalize( vec3( m.get( 'n' ).xy.add( sl.mul( .6 ) ), m.get( 'n' ).z ) ), lc ) ) );
		m.get( 'snow' ).mulAssign( sub( 1., lc ) );

	} );

	If( true, () => {

		const s = float( uLn_l( P.xy.sub( LO ).div( LS ).add( .5 ), 3. ).r ).toVar();
		m.get( 'a' ).mulAssign( mix( 1., .55, clamp( s.mul( 4. ), 0., 1. ) ) );

	} );

	If( R.lessThan( 200. ), () => {

		const t = float( uTm.mul( .03 ) ).toVar(), k0 = float( fract( t ) ).toVar(), w = float( abs( k0.mul( 2. ).sub( 1. ) ) ).toVar();
		const u = vec2( P.xy.sub( VO ) ).toVar();
		const dr = vec2( normalize( u.add( vec2( 40., 9. ) ) ) ).toVar();
		const a = float( uD_s( u.sub( dr.mul( k0 ).mul( 34. ) ).div( 70. ), 2. ).b ).toVar(), b = float( uD_s( u.sub( dr.mul( fract( t.add( .5 ) ) ).mul( 34. ) ).add( 9. ).div( 70. ), 2. ).b ).toVar();
		const c = float( mix( a, b, w ) ).toVar();
		const in_ = float( smoothstep( 128., 108., R ) ).toVar();
		em.addAssign( bb( mix( .30, 1.1, smoothstep( .40, .72, c ) ) ).mul( 1.8 ).mul( in_ ).mul( uLk ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .03 ), in_ ) );

	} );

	If( lw.x.sub( lw.y ).lessThan( 1.5 ).and( P.z.lessThan( lw.z.add( 1.2 ) ) ), () => {

		const k = float( smoothstep( 1.2, - .6, lw.x.sub( lw.y ) ).mul( uLk ) ).toVar();
		em.addAssign( lwF( P.xy, lw, fp ).mul( k ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .022 ), k ) );
		m.get( 'snow' ).assign( 0. );

	} );

	If( gr.lessThan( 33. ), () => {

		const g4 = vec4( uD_s( P.xy.div( 5.3 ).add( uTm.mul( .004 ) ), 0. ) ).toVar();
		const h = float( smoothstep( .56, .80, vn( gd.mul( .23 ).add( 3. ) ).mul( .7 ).add( mul( .45, g4.b ) ) ).mul( smoothstep( 33., 24., gr ) ) ).toVar();
		em.addAssign( bb( add( .42, mul( .42, h ).mul( add( .7, mul( .5, vn( vec2( uTm.mul( 1.7 ), gd.x.mul( .3 ) ) ) ) ) ) ) ).mul( h ).mul( 1.2 ) );

	} );

	const ao = float( mix( 1., uK_s( iu( P.xy ) ).r, inn( P.xy ) ) ).toVar();

	If( gr.lessThan( 36. ), () => {

		ao.mulAssign( mix( 1., .42, smoothstep( 0., 24., sub( 791.46, P.z ) ) ) );

	} );

	If( lw.x.sub( lw.y ).lessThan( 8. ), () => {

		ao.mulAssign( mix( 1., .6, smoothstep( 8., 1., lw.x.sub( lw.y ) ) ) );

	} );

	const sh = float( sunSh( P.add( vec3( nrmOf( nm ).xy.mul( 6. ), add( 2., vL.mul( .0035 ) ) ) ) ) ).toVar();
	const E = vec3( sunT( P.z ) ).toVar();

	If( om.greaterThan( 0. ), () => {

		sh.mulAssign( osS( P ) );

	} );

	const nl = float( max( dot( m.get( 'n' ), uKs ), 0. ) ).toVar();
	const Es = vec3( E.mul( nl ).mul( sh ) ).toVar();
	const Ek = vec3( irr( P.z ).mul( ao ).mul( add( .62, mul( .38, m.get( 'n' ).z ) ) ).mul( mix( .55, 1., plumeSh( P ) ) ) ).toVar();
	const bn = vec3( E.mul( max( uKs.z, 0. ) ).mul( .5 ).add( irr( P.z ) ).mul( .22 ).mul( sub( 1., ao.mul( .6 ) ) ).mul( mix( vec3( .8, .62, .45 ), vec3( .5 ), smoothstep( 0., - 6000., P.x ) ) ) ).toVar();
	Ek.addAssign( vec3( .017, .024, .036 ).mul( add( .45, mul( .75, max( dot( m.get( 'n' ), vec3( - .35, - .45, .82 ) ), 0. ) ) ) ).mul( ao ).add( lavaGlow( P.xy, P.z ).mul( add( .35, mul( .65, ao ) ) ) ) );

	If( om.greaterThan( 0. ), () => {

		Ek.addAssign( osG( P ).mul( 3.14159 ) );

	} );

	If( uBo.w.greaterThan( 0. ), () => {

		const bl = vec3( uBo.xyz.sub( P ) ).toVar();
		const b2 = float( dot( bl, bl ) ).toVar();
		Ek.addAssign( vec3( .55, .65, 1. ).mul( uBo.w ).mul( 3.2e6 ).div( b2.add( 1.6e6 ) ).mul( add( .4, mul( .6, max( dot( m.get( 'n' ), normalize( bl ) ), 0. ) ) ) ) );

	} );

	const c = vec3( m.get( 'a' ).div( PI ).mul( Es.add( Ek ).add( bn ) ) ).toVar();

	If( uMk.greaterThan( .01 ), () => {

		const Fw = float( add( .02, mul( .98, pow( sub( 1., clamp( dot( v, m.get( 'n' ) ), 0., 1. ) ), 5. ) ) ) ).toVar();
		c.assign( mix( c, irr( P.z ).mul( .33 ).add( vec3( .003, .004, .006 ) ), Fw.mul( max( pd, mul( .10, uMk ).mul( sub( 1., m.get( 'snow' ) ) ) ) ) ) );

	} );

	If( true, () => {

		const h = vec3( normalize( v.add( uKs ) ) ).toVar();
		const s = float( pow( max( dot( m.get( 'n' ), h ), 0. ), mix( 18., 90., max( wt, m.get( 'wet' ) ) ) ).mul( mix( .012, .20, max( max( wt, m.get( 'wet' ) ), m.get( 'snow' ).mul( .35 ) ) ) ) ).toVar();
		c.addAssign( E.mul( sh ).mul( nl ).mul( s ).mul( .35 ) );

	} );

	If( m.get( 'snow' ).greaterThan( .01 ), () => {

		c.addAssign( m.get( 'snow' ).mul( E ).mul( sh ).mul( pow( max( dot( v.negate(), uKs ), 0. ), 4. ) ).mul( .02 ) );

	} );

	return vec4( c.add( em ), 1. );

}, { vP: 'vec3', vL: 'float', return: 'vec4' } );
